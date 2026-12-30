import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, text, timestamp } from "drizzle-orm/pg-core";
import { commerceSchema, user } from "./auth";

export const CATALOG_ARCHETYPES = [
  "PUJA_RITUAL",
  "CONSULTATION",
  "PHYSICAL_PRODUCT",
  "ASTROLOGY_REPORT",
] as const;

export type CatalogArchetype = (typeof CATALOG_ARCHETYPES)[number];

export const LIFE_GOALS = [
  "health",
  "wealth",
  "marriage",
  "career",
  "education",
  "dosh-nivaran",
  "homam",
  "astrology",
  "vastu",
  "purohit",
  "samagri",
] as const;

export type LifeGoal = (typeof LIFE_GOALS)[number];

export interface CatalogFaqItem {
  question: string;
  answer: string;
}

export interface CatalogArchetypeMeta {
  // PUJA_RITUAL fields
  durationMinutes?: number;
  samagriIncluded?: boolean;
  livestreamAvailable?: boolean;
  templeLocation?: string;
  panditCount?: number;
  requiresSinglePersonSankalp?: boolean;
  legacyProductId?: number;
  eventDateLabel?: string;
  registrationClosesLabel?: string;
  participationLabel?: string;
  purposeLabel?: string;
  orderedCategories?: string[];

  // CONSULTATION fields
  consultationMode?: "video" | "phone" | "in_person" | "hybrid";
  requiresBirthDetails?: boolean;
  requiresFloorplan?: boolean;
  languages?: string[];

  // ASTROLOGY_REPORT fields
  reportType?: string;
  defaultChartStyle?: "NORTH_INDIAN" | "SOUTH_INDIAN";
  divisionalCharts?: string[];
  pageCountEstimate?: number;
  commercialApproved?: boolean;

  // PHYSICAL_PRODUCT fields
  origin?: string;
  material?: string;
  dimensions?: string;
  shipsInternationally?: boolean;
  dispatchDays?: number;
}

/**
 * Unified Catalog Categories (lives inside isolated `commerce` schema — Day-1 Guardrail #1).
 */
export const catalogCategory = commerceSchema.table(
  "catalog_category",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    archetype: text("archetype").$type<CatalogArchetype>().notNull(),
    tag: text("tag"),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_catalog_category_archetype").on(table.archetype, table.active)]
);

/**
 * Unified Catalog Items supporting 3 archetypes:
 * - PUJA_RITUAL (online/temple pujas, homams, anushthans, dosh nivaran)
 * - CONSULTATION (Jyotish astrology, Vastu shastra, Purohit ceremonies)
 * - PHYSICAL_PRODUCT (pooja samagri kits, yantras, rudraksha, brassware)
 *
 * All prices stored in exact integer minor units (INR paise / optional USD cents override).
 */
export const catalogItem = commerceSchema.table(
  "catalog_item",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    archetype: text("archetype").$type<CatalogArchetype>().notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => catalogCategory.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    deity: text("deity"),
    lifeGoal: text("life_goal").$type<LifeGoal>(),
    primaryImageUrl: text("primary_image_url"),
    galleryUrls: jsonb("gallery_urls").$type<string[]>().notNull().default([]),
    basePriceInrPaise: integer("base_price_inr_paise").notNull(),
    basePriceUsdCents: integer("base_price_usd_cents"),
    hsnSacCode: text("hsn_sac_code"),
    gstRateBps: integer("gst_rate_bps").notNull().default(0),
    weightGrams: integer("weight_grams"),
    stockQty: integer("stock_qty"),
    benefits: jsonb("benefits").$type<string[]>().notNull().default([]),
    inclusions: jsonb("inclusions").$type<string[]>().notNull().default([]),
    faqs: jsonb("faqs").$type<CatalogFaqItem[]>().notNull().default([]),
    archetypeMeta: jsonb("archetype_meta").$type<CatalogArchetypeMeta>().notNull().default({}),
    metaTitle: text("meta_title"),
    metaDescription: text("meta_description"),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ratingAvgX100: integer("rating_avg_x100").notNull().default(490),
    reviewCount: integer("review_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_catalog_item_archetype_pub").on(table.archetype, table.published),
    index("idx_catalog_item_category").on(table.categoryId),
    index("idx_catalog_item_life_goal").on(table.lifeGoal),
    index("idx_catalog_item_featured").on(table.featured, table.published),
    index("idx_catalog_item_fts").using(
      "gin",
      sql`to_tsvector('english', coalesce(${table.title}, '') || ' ' || coalesce(${table.shortDescription}, '') || ' ' || coalesce(${table.deity}, '') || ' ' || coalesce(${table.lifeGoal}, ''))`
    ),
  ]
);

/**
 * Packages, ritual tiers, consultation durations, or physical product SKUs.
 */
export const catalogVariant = commerceSchema.table(
  "catalog_variant",
  {
    id: text("id").primaryKey(),
    itemId: text("item_id")
      .notNull()
      .references(() => catalogItem.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    priceInrPaise: integer("price_inr_paise").notNull(),
    priceUsdCents: integer("price_usd_cents"),
    stockQty: integer("stock_qty"),
    durationMinutes: integer("duration_minutes"),
    highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
    isDefault: boolean("is_default").notNull().default(false),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_catalog_variant_item").on(table.itemId, table.active)]
);

/**
 * Devotee reviews & testimonials tied to catalog items.
 */
export const catalogReview = commerceSchema.table(
  "catalog_review",
  {
    id: text("id").primaryKey(),
    itemId: text("item_id")
      .notNull()
      .references(() => catalogItem.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    authorLocation: text("author_location"),
    rating: integer("rating").notNull(),
    title: text("title"),
    comment: text("comment").notNull(),
    verifiedBooking: boolean("verified_booking").notNull().default(true),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("idx_catalog_review_item").on(table.itemId, table.published)]
);
