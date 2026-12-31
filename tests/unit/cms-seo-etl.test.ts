import { describe, expect, it } from "vitest";
import { stripWordPressShortcodesAndHtml } from "../../scripts/etl/html-sanitizer";
import { auditOriginalAttachments, isWpThumbnailFilename } from "../../scripts/etl/media-to-r2";
import { parseMySqlValuesClause } from "../../scripts/etl/wp-sql-parser";
import {
  blogPostInputSchema,
  festivalCampaignInputSchema,
  urlRedirectInputSchema,
} from "@/modules/cms/cms.types";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildOrganizationJsonLd,
} from "@/modules/seo/json-ld";
import { normalizeRedirectPath } from "@/modules/seo/redirect.service";

describe("Phase 5 — CMS, SEO JSON-LD, Redirects & Legacy ETL", () => {
  it("strips WPBakery/WoodMart/Elementor shortcodes and script tags cleanly", () => {
    const raw =
      '[vc_row][woodmart_title title="Diwali"]<h2>Shree Mahalakshmi</h2><script>alert(1)</script><p>Perform with <strong>Kashyap Gotra</strong> &amp; devotion.</p>[/vc_row]';
    const clean = stripWordPressShortcodesAndHtml(raw);
    expect(clean).not.toContain("[vc_row]");
    expect(clean).not.toContain("woodmart_title");
    expect(clean).not.toContain("alert(1)");
    expect(clean).toContain("## Shree Mahalakshmi");
    expect(clean).toContain("Kashyap Gotra & devotion.");
  });

  it("identifies WP auto-generated thumbnails and retains only original media attachments", () => {
    expect(isWpThumbnailFilename("2026/04/VV-logo-full.png")).toBe(false);
    expect(isWpThumbnailFilename("2026/04/rudrabhishek-300x300.jpg")).toBe(true);
    expect(isWpThumbnailFilename("2026/04/banner-1024x576.webp")).toBe(true);
    expect(isWpThumbnailFilename("2026/04/temple-scaled.jpg")).toBe(true);

    const audit = auditOriginalAttachments([
      "2026/04/VV-logo-full.png",
      "2026/04/VV-logo-full-300x100.png",
      "2026/04/mahalakshmi-puja.jpg",
      "2026/04/mahalakshmi-puja-150x150.jpg",
      "2026/04/woocommerce-placeholder.png",
    ]);
    expect(audit.originalAssetsSelected).toEqual([
      "2026/04/VV-logo-full.png",
      "2026/04/mahalakshmi-puja.jpg",
    ]);
    expect(audit.skippedThumbnailsOrDummy).toBe(3);
  });

  it("parses MySQL VALUES tuples with escaped quotes and NULLs", () => {
    const rows = parseMySqlValuesClause(
      "(39,'Mahalakshmi\\'s Puja',NULL,1,'2026-10-23'),(40,'Info Strip','Line1\\nLine2',1,'2026-10-23')"
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual([39, "Mahalakshmi's Puja", null, 1, "2026-10-23"]);
    expect(rows[1]?.[2]).toBe("Line1\nLine2");
  });

  it("normalizes redirect paths and validates CMS & redirect Zod schemas", () => {
    expect(normalizeRedirectPath("/Product/Rudrabhishek-Puja///")).toBe(
      "/product/rudrabhishek-puja"
    );
    const parsedRedirect = urlRedirectInputSchema.parse({
      sourcePath: "product/Mahalakshmi-Puja/",
      targetPath: "/pujas/mahalakshmi-puja",
    });
    expect(parsedRedirect.sourcePath).toBe("/product/mahalakshmi-puja");
    expect(parsedRedirect.statusCode).toBe(301);

    const parsedBlog = blogPostInputSchema.parse({
      slug: "sankalp-guide",
      title: "Guide to Sacred Sankalp",
      excerpt: "Understand how personalized Sankalp anchors online Vedic ceremonies.",
      contentMdx: "Sankalp establishes time, place, Gotra, and spiritual intention clearly.",
    });
    expect(parsedBlog.category).toBe("Vedic Guides");

    const parsedFest = festivalCampaignInputSchema.parse({
      slug: "diwali-2026",
      name: "Diwali Mahalakshmi Anushthan",
      startsAt: "2026-10-15T00:00:00Z",
      endsAt: "2026-11-06T23:59:59Z",
    });
    expect(parsedFest.published).toBe(false);
  });

  it("builds valid Schema.org JSON-LD payloads for Organization, Breadcrumb, FAQ & Article", () => {
    const org = buildOrganizationJsonLd();
    expect(org["@type"]).toBe("Organization");
    expect(org.name).toBe("Vidhividhan");

    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Gyan Ganga", path: "/blog" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");

    const faq = buildFaqJsonLd([
      { question: "What is Gotra?", answer: "Ancestral rishi lineage; Kashyap if unknown." },
    ]);
    expect(faq?.["@type"]).toBe("FAQPage");

    const article = buildArticleJsonLd({
      id: "b1",
      slug: "sankalp-guide",
      title: "Sankalp Guide",
      excerpt: "Excerpt text",
      contentMdx: "Body content",
      coverImageUrl: null,
      category: "Vedic Guides",
      tags: [],
      relatedItemIds: [],
      authorName: "Acharya Desk",
      metaTitle: null,
      metaDescription: null,
      readingTimeMin: 4,
      published: true,
      publishedAt: "2026-12-30T00:00:00Z",
      createdAt: "2026-12-30T00:00:00Z",
      updatedAt: "2026-12-30T00:00:00Z",
    });
    expect(article["@type"]).toBe("Article");
    expect(article.headline).toBe("Sankalp Guide");
  });
});
