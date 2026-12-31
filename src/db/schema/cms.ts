import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { commerceSchema } from "./auth";

export const REDIRECT_ORIGINS = ["wp-etl", "manual"] as const;
export type RedirectOrigin = (typeof REDIRECT_ORIGINS)[number];

export const LEGACY_WP_ENTITY_TYPES = [
  "product",
  "product_cat",
  "post",
  "attachment",
  "comment",
] as const;
export type LegacyWpEntityType = (typeof LEGACY_WP_ENTITY_TYPES)[number];

/**
 * Lightweight Option-A CMS table inside `commerce` schema.
 * Accessed strictly through `src/modules/cms/cms.service.ts` so upgrading
 * to Payload CMS 3.0 (Option E) requires swapping only the service adapter.
 */
export const cmsPage = commerceSchema.table("cms_page", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  blocks: jsonb("blocks").$type<unknown[]>().notNull().default([]),
  published: boolean("published").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * F14: Gyan Ganga Vedic blog & knowledge hub articles (Guardrail #1 & #2).
 */
export const blogPost = commerceSchema.table(
  "blog_post",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    contentMdx: text("content_mdx").notNull(),
    blocks: jsonb("blocks").$type<unknown[]>().notNull().default([]),
    coverImageUrl: text("cover_image_url"),
    category: text("category").notNull().default("Vedic Guides"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    relatedItemIds: jsonb("related_item_ids").$type<string[]>().notNull().default([]),
    authorName: text("author_name").notNull().default("Vidhividhan Acharya Desk"),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    readingTimeMin: integer("reading_time_min").notNull().default(5),
    published: boolean("published").notNull().default(false),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_blog_post_pub_date").on(table.published, table.publishedAt),
    index("idx_blog_post_category").on(table.category, table.published),
    index("idx_blog_post_fts").using(
      "gin",
      sql`to_tsvector('english', coalesce(${table.title}, '') || ' ' || coalesce(${table.excerpt}, '') || ' ' || coalesce(${table.contentMdx}, ''))`
    ),
  ]
);

/**
 * F14: Zero-deploy Festival Campaign landing pages (Diwali, Navratri, Mahashivratri, Shravan).
 */
export const festivalCampaign = commerceSchema.table(
  "festival_campaign",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    eyebrow: text("eyebrow").notNull().default("Sacred Festival Special"),
    heroImageUrl: text("hero_image_url"),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at").notNull(),
    featuredItemIds: jsonb("featured_item_ids").$type<string[]>().notNull().default([]),
    promoCouponCode: text("promo_coupon_code"),
    blocks: jsonb("blocks").$type<unknown[]>().notNull().default([]),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    published: boolean("published").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_festival_campaign_pub_window").on(table.published, table.startsAt, table.endsAt),
  ]
);

/**
 * F16: Legacy WordPress/WooCommerce 301/308 SEO Redirect map (Redis-cached).
 */
export const urlRedirect = commerceSchema.table(
  "url_redirect",
  {
    id: text("id").primaryKey(),
    sourcePath: text("source_path").notNull().unique(),
    targetPath: text("target_path").notNull(),
    statusCode: integer("status_code").notNull().default(301),
    sourceOrigin: text("source_origin").$type<RedirectOrigin>().notNull().default("manual"),
    active: boolean("active").notNull().default(true),
    hitCount: integer("hit_count").notNull().default(0),
    lastHitAt: timestamp("last_hit_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_url_redirect_source_active").on(table.sourcePath, table.active)]
);

/**
 * F15: Deterministic idempotent WordPress ETL ID bridge.
 */
export const legacyIdMap = commerceSchema.table(
  "legacy_id_map",
  {
    id: text("id").primaryKey(),
    wpEntityType: text("wp_entity_type").$type<LegacyWpEntityType>().notNull(),
    wpId: integer("wp_id").notNull(),
    targetTable: text("target_table").notNull(),
    targetId: text("target_id").notNull(),
    legacyUrl: text("legacy_url"),
    migratedAt: timestamp("migrated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("uidx_legacy_id_map_entity_wpid").on(table.wpEntityType, table.wpId)]
);
