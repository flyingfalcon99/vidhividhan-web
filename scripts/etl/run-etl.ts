import crypto from "node:crypto";
import fs from "node:fs";
import { getDb } from "@/db";
import { blogPost, legacyIdMap, urlRedirect } from "@/db/schema/cms";
import { normalizeRedirectPath } from "@/modules/seo/redirect.service";
import { LEGACY_SQL_GZ_PATH, WP_TABLE_PREFIX } from "./config";
import { stripWordPressShortcodesAndHtml } from "./html-sanitizer";
import { auditOriginalAttachments } from "./media-to-r2";
import { verifyLegacySnippetsParity } from "./verify-snippets";
import { parseWpSqlGzDump } from "./wp-sql-parser";

function inferNewCatalogPath(slug: string, title: string): string {
  const hay = `${slug} ${title}`.toLowerCase();
  if (/(vastu|kundli|kundali|astrolog|horoscope|jyotish|purohit|consult)/.test(hay)) {
    return `/consultations/${slug}`;
  }
  if (/(samagri|yantra|rudraksha|mala|brass|kit|idol|murti|shankh|dhoop)/.test(hay)) {
    return `/shop/${slug}`;
  }
  return `/pujas/${slug}`;
}

async function main() {
  const isApply = process.argv.includes("--apply");
  const isDryRun = !isApply || process.argv.includes("--dry-run");

  console.log(`\n=== Vidhividhan Legacy WordPress ETL (${isDryRun ? "DRY-RUN" : "APPLY"}) ===`);
  console.log(`Source SQL: ${LEGACY_SQL_GZ_PATH}`);

  if (!fs.existsSync(LEGACY_SQL_GZ_PATH)) {
    console.error(`Legacy SQL dump not found at ${LEGACY_SQL_GZ_PATH}`);
    process.exit(1);
  }

  const parsed = await parseWpSqlGzDump(LEGACY_SQL_GZ_PATH, WP_TABLE_PREFIX);

  const publishedProducts = parsed.posts.filter(
    (p) => p.postType === "product" && p.postStatus === "publish" && p.postName
  );
  const publishedBlogs = parsed.posts.filter(
    (p) => p.postType === "post" && p.postStatus === "publish" && p.postName
  );
  const attachments = parsed.posts.filter((p) => p.postType === "attachment");

  const attachedFiles = attachments
    .map((att) => parsed.postMetaPrices.get(att.id)?.attachedFile ?? "")
    .filter(Boolean);
  const mediaAudit = auditOriginalAttachments(attachedFiles);

  const snippetParity = verifyLegacySnippetsParity(parsed.snippets);

  const productCategories = parsed.taxonomies
    .filter((t) => t.taxonomy === "product_cat")
    .map((t) => parsed.terms.find((term) => term.termId === t.termId))
    .filter((term): term is { termId: number; name: string; slug: string } => Boolean(term));

  // Build legacy 301 redirect rules
  const redirectCandidates: Array<{
    wpEntityType: "product" | "product_cat" | "post";
    wpId: number;
    sourcePath: string;
    targetPath: string;
  }> = [];

  for (const prod of publishedProducts) {
    redirectCandidates.push({
      wpEntityType: "product",
      wpId: prod.id,
      sourcePath: normalizeRedirectPath(`/product/${prod.postName}`),
      targetPath: inferNewCatalogPath(prod.postName, prod.postTitle),
    });
  }

  for (const cat of productCategories) {
    redirectCandidates.push({
      wpEntityType: "product_cat",
      wpId: cat.termId,
      sourcePath: normalizeRedirectPath(`/product-category/${cat.slug}`),
      targetPath: `/pujas?category=${encodeURIComponent(cat.slug)}`,
    });
  }

  for (const post of publishedBlogs) {
    redirectCandidates.push({
      wpEntityType: "post",
      wpId: post.id,
      sourcePath: normalizeRedirectPath(`/${post.postName}`),
      targetPath: `/blog/${post.postName}`,
    });
  }

  console.log("\n[1] Legacy Content & Catalog Counts:");
  console.log(`  - Published WooCommerce products: ${publishedProducts.length}`);
  console.log(`  - Product categories:             ${productCategories.length}`);
  console.log(`  - Published WordPress blogs:      ${publishedBlogs.length}`);
  console.log(`  - Generated 301 redirect rules:   ${redirectCandidates.length}`);

  console.log("\n[2] Original-Only Media Audit (Skipping WP Thumbnails):");
  console.log(`  - Total attachment rows in DB:    ${mediaAudit.totalAttachmentsInDb}`);
  console.log(`  - Original media selected for R2: ${mediaAudit.originalAssetsSelected.length}`);
  console.log(`  - Skipped thumbnails/dummies:     ${mediaAudit.skippedThumbnailsOrDummy}`);

  console.log("\n[3] Active Code Snippets Parity Audit:");
  console.log(
    `  - Total snippets: ${snippetParity.totalSnippets} | Active: ${snippetParity.activeCount} | Inactive/Trashed: ${snippetParity.inactiveOrTrashedCount}`
  );
  for (const check of snippetParity.parityChecks) {
    console.log(
      `    [${check.verified ? "PASS" : "FAIL"}] #${check.snippetId} ${check.name} -> ${check.targetModule}`
    );
  }
  console.log(`  - 100% Active Snippet Parity:     ${snippetParity.allActiveCovered ? "YES" : "NO"}`);

  if (isDryRun) {
    console.log("\nDry-run complete (no database writes). Pass --apply to upsert into Neon.");
    return;
  }

  // Apply idempotent upserts into Neon (blogs + legacy_id_map + url_redirect)
  const db = getDb();
  const now = new Date();
  let redirectsUpserted = 0;
  let blogsUpserted = 0;

  for (const rule of redirectCandidates) {
    await db
      .insert(urlRedirect)
      .values({
        id: crypto.randomUUID(),
        sourcePath: rule.sourcePath,
        targetPath: rule.targetPath,
        statusCode: 301,
        sourceOrigin: "wp-etl",
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: urlRedirect.sourcePath });

    await db
      .insert(legacyIdMap)
      .values({
        id: crypto.randomUUID(),
        wpEntityType: rule.wpEntityType,
        wpId: rule.wpId,
        targetTable: "url_redirect",
        targetId: rule.targetPath,
        legacyUrl: rule.sourcePath,
        migratedAt: now,
      })
      .onConflictDoNothing({ target: [legacyIdMap.wpEntityType, legacyIdMap.wpId] });

    redirectsUpserted++;
  }

  for (const post of publishedBlogs) {
    const cleanBody = stripWordPressShortcodesAndHtml(post.postContent);
    const cleanExcerpt =
      stripWordPressShortcodesAndHtml(post.postExcerpt) || cleanBody.slice(0, 240);
    if (cleanBody.length < 20) continue;

    await db
      .insert(blogPost)
      .values({
        id: `wp-blog-${post.id}`,
        slug: post.postName,
        title: post.postTitle,
        excerpt: cleanExcerpt,
        contentMdx: cleanBody,
        category: "Vedic Guides",
        tags: ["Vidhividhan Archive"],
        authorName: "Vidhividhan Acharya Desk",
        readingTimeMin: Math.max(2, Math.ceil(cleanBody.split(/\s+/).length / 200)),
        published: true,
        publishedAt: post.postDate ? new Date(post.postDate) : now,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: blogPost.slug });

    blogsUpserted++;
  }

  console.log(
    `\nApplied cleanly to Neon: ${redirectsUpserted} redirect mappings ensured, ${blogsUpserted} legacy blogs ensured.`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
