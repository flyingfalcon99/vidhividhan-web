import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { blogPost, festivalCampaign } from "@/db/schema/cms";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";
import {
  blogPostInputSchema,
  festivalCampaignInputSchema,
  type BlogPostDto,
  type FestivalCampaignDto,
  type MarketingBlock,
} from "./cms.types";

function toBlogDto(row: typeof blogPost.$inferSelect): BlogPostDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    contentMdx: row.contentMdx,
    coverImageUrl: row.coverImageUrl,
    category: row.category,
    tags: row.tags ?? [],
    relatedItemIds: row.relatedItemIds ?? [],
    authorName: row.authorName,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    readingTimeMin: row.readingTimeMin,
    published: row.published,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toCampaignDto(row: typeof festivalCampaign.$inferSelect): FestivalCampaignDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    eyebrow: row.eyebrow,
    heroImageUrl: row.heroImageUrl,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    featuredItemIds: row.featuredItemIds ?? [],
    promoCouponCode: row.promoCouponCode,
    blocks: (row.blocks ?? []) as MarketingBlock[],
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    published: row.published,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function safeRevalidate(paths: string[]) {
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Ignore outside Next.js request lifecycle (e.g. unit tests / scripts)
    }
  }
}

export async function listAllAdminBlogs(): Promise<BlogPostDto[]> {
  const rows = await getDb().select().from(blogPost).orderBy(desc(blogPost.updatedAt));
  return rows.map(toBlogDto);
}

export async function createAdminBlog(
  actor: { userId: string; role: string },
  rawInput: unknown
): Promise<BlogPostDto> {
  const input = blogPostInputSchema.parse(rawInput);
  const now = new Date();
  const id = crypto.randomUUID();

  const [created] = await getDb()
    .insert(blogPost)
    .values({
      id,
      slug: input.slug,
      title: input.title,
      excerpt: input.excerpt,
      contentMdx: input.contentMdx,
      coverImageUrl: input.coverImageUrl || null,
      category: input.category,
      tags: input.tags,
      relatedItemIds: input.relatedItemIds,
      authorName: input.authorName,
      metaTitle: input.metaTitle || null,
      metaDescription: input.metaDescription || null,
      readingTimeMin: input.readingTimeMin,
      published: input.published,
      publishedAt: input.published ? now : null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CMS_BLOG_CREATED",
    entityType: "blog_post",
    entityId: id,
    diff: { slug: input.slug, published: input.published },
  });

  safeRevalidate(["/blog", `/blog/${input.slug}`, "/sitemap.xml"]);
  return toBlogDto(created!);
}

export async function updateAdminBlog(
  actor: { userId: string; role: string },
  id: string,
  rawInput: unknown
): Promise<BlogPostDto | null> {
  const partial = blogPostInputSchema.partial().parse(rawInput);
  const db = getDb();
  const [existing] = await db.select().from(blogPost).where(eq(blogPost.id, id)).limit(1);
  if (!existing) return null;

  const now = new Date();
  const nextPublished = partial.published ?? existing.published;
  const [updated] = await db
    .update(blogPost)
    .set({
      ...(partial.slug !== undefined ? { slug: partial.slug } : {}),
      ...(partial.title !== undefined ? { title: partial.title } : {}),
      ...(partial.excerpt !== undefined ? { excerpt: partial.excerpt } : {}),
      ...(partial.contentMdx !== undefined ? { contentMdx: partial.contentMdx } : {}),
      ...(partial.coverImageUrl !== undefined
        ? { coverImageUrl: partial.coverImageUrl || null }
        : {}),
      ...(partial.category !== undefined ? { category: partial.category } : {}),
      ...(partial.tags !== undefined ? { tags: partial.tags } : {}),
      ...(partial.relatedItemIds !== undefined ? { relatedItemIds: partial.relatedItemIds } : {}),
      ...(partial.authorName !== undefined ? { authorName: partial.authorName } : {}),
      ...(partial.metaTitle !== undefined ? { metaTitle: partial.metaTitle || null } : {}),
      ...(partial.metaDescription !== undefined
        ? { metaDescription: partial.metaDescription || null }
        : {}),
      ...(partial.readingTimeMin !== undefined ? { readingTimeMin: partial.readingTimeMin } : {}),
      published: nextPublished,
      publishedAt: nextPublished ? (existing.publishedAt ?? now) : existing.publishedAt,
      updatedAt: now,
    })
    .where(eq(blogPost.id, id))
    .returning();

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CMS_BLOG_UPDATED",
    entityType: "blog_post",
    entityId: id,
    diff: { slug: updated?.slug, published: nextPublished },
  });

  safeRevalidate(["/blog", `/blog/${existing.slug}`, `/blog/${updated?.slug ?? existing.slug}`]);
  return updated ? toBlogDto(updated) : null;
}

export async function deleteAdminBlog(
  actor: { userId: string; role: string },
  id: string
): Promise<boolean> {
  const [deleted] = await getDb()
    .delete(blogPost)
    .where(eq(blogPost.id, id))
    .returning({ id: blogPost.id, slug: blogPost.slug });
  if (!deleted) return false;

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CMS_BLOG_DELETED",
    entityType: "blog_post",
    entityId: id,
    diff: { slug: deleted.slug },
  });

  safeRevalidate(["/blog", `/blog/${deleted.slug}`]);
  return true;
}

export async function listAllAdminFestivals(): Promise<FestivalCampaignDto[]> {
  const rows = await getDb()
    .select()
    .from(festivalCampaign)
    .orderBy(desc(festivalCampaign.startsAt));
  return rows.map(toCampaignDto);
}

export async function createAdminFestival(
  actor: { userId: string; role: string },
  rawInput: unknown
): Promise<FestivalCampaignDto> {
  const input = festivalCampaignInputSchema.parse(rawInput);
  const now = new Date();
  const id = crypto.randomUUID();

  const [created] = await getDb()
    .insert(festivalCampaign)
    .values({
      id,
      slug: input.slug,
      name: input.name,
      eyebrow: input.eyebrow,
      heroImageUrl: input.heroImageUrl || null,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      featuredItemIds: input.featuredItemIds,
      promoCouponCode: input.promoCouponCode || null,
      blocks: input.blocks,
      metaTitle: input.metaTitle || null,
      metaDescription: input.metaDescription || null,
      published: input.published,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CMS_FESTIVAL_CREATED",
    entityType: "festival_campaign",
    entityId: id,
    diff: { slug: input.slug, published: input.published },
  });

  safeRevalidate(["/festivals", `/festivals/${input.slug}`, "/account"]);
  return toCampaignDto(created!);
}

export async function updateAdminFestival(
  actor: { userId: string; role: string },
  id: string,
  rawInput: unknown
): Promise<FestivalCampaignDto | null> {
  const partial = festivalCampaignInputSchema.partial().parse(rawInput);
  const db = getDb();
  const [existing] = await db
    .select()
    .from(festivalCampaign)
    .where(eq(festivalCampaign.id, id))
    .limit(1);
  if (!existing) return null;

  const [updated] = await db
    .update(festivalCampaign)
    .set({
      ...(partial.slug !== undefined ? { slug: partial.slug } : {}),
      ...(partial.name !== undefined ? { name: partial.name } : {}),
      ...(partial.eyebrow !== undefined ? { eyebrow: partial.eyebrow } : {}),
      ...(partial.heroImageUrl !== undefined ? { heroImageUrl: partial.heroImageUrl || null } : {}),
      ...(partial.startsAt !== undefined ? { startsAt: new Date(partial.startsAt) } : {}),
      ...(partial.endsAt !== undefined ? { endsAt: new Date(partial.endsAt) } : {}),
      ...(partial.featuredItemIds !== undefined
        ? { featuredItemIds: partial.featuredItemIds }
        : {}),
      ...(partial.promoCouponCode !== undefined
        ? { promoCouponCode: partial.promoCouponCode || null }
        : {}),
      ...(partial.blocks !== undefined ? { blocks: partial.blocks } : {}),
      ...(partial.metaTitle !== undefined ? { metaTitle: partial.metaTitle || null } : {}),
      ...(partial.metaDescription !== undefined
        ? { metaDescription: partial.metaDescription || null }
        : {}),
      ...(partial.published !== undefined ? { published: partial.published } : {}),
      updatedAt: new Date(),
    })
    .where(eq(festivalCampaign.id, id))
    .returning();

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CMS_FESTIVAL_UPDATED",
    entityType: "festival_campaign",
    entityId: id,
    diff: { slug: updated?.slug, published: updated?.published },
  });

  safeRevalidate([
    "/festivals",
    `/festivals/${existing.slug}`,
    `/festivals/${updated?.slug ?? existing.slug}`,
    "/account",
  ]);
  return updated ? toCampaignDto(updated) : null;
}

export async function deleteAdminFestival(
  actor: { userId: string; role: string },
  id: string
): Promise<boolean> {
  const [deleted] = await getDb()
    .delete(festivalCampaign)
    .where(eq(festivalCampaign.id, id))
    .returning({ id: festivalCampaign.id, slug: festivalCampaign.slug });
  if (!deleted) return false;

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CMS_FESTIVAL_DELETED",
    entityType: "festival_campaign",
    entityId: id,
    diff: { slug: deleted.slug },
  });

  safeRevalidate(["/festivals", `/festivals/${deleted.slug}`]);
  return true;
}
