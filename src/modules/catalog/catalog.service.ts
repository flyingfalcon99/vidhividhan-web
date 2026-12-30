import { and, asc, desc, eq, inArray, isNotNull, ne, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import {
  CATALOG_ARCHETYPES,
  catalogCategory,
  catalogItem,
  catalogReview,
  catalogVariant,
  type CatalogArchetype,
} from "@/db/schema/catalog";
import { getEnv } from "@/lib/env";
import {
  catalogQuerySchema,
  type CatalogCategoryDto,
  type CatalogItemDetail,
  type CatalogItemSummary,
  type CatalogQueryInput,
  type CatalogQueryParams,
  type CatalogReviewDto,
  type CatalogVariantDto,
} from "./catalog.types";

function isDatabaseConfigured(): boolean {
  return Boolean(getEnv().DATABASE_URL);
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

const summarySelectColumns = {
  id: catalogItem.id,
  slug: catalogItem.slug,
  archetype: catalogItem.archetype,
  categorySlug: catalogCategory.slug,
  categoryName: catalogCategory.name,
  title: catalogItem.title,
  subtitle: catalogItem.subtitle,
  shortDescription: catalogItem.shortDescription,
  deity: catalogItem.deity,
  lifeGoal: catalogItem.lifeGoal,
  primaryImageUrl: catalogItem.primaryImageUrl,
  basePriceInrPaise: catalogItem.basePriceInrPaise,
  basePriceUsdCents: catalogItem.basePriceUsdCents,
  gstRateBps: catalogItem.gstRateBps,
  stockQty: catalogItem.stockQty,
  archetypeMeta: catalogItem.archetypeMeta,
  featured: catalogItem.featured,
  ratingAvgX100: catalogItem.ratingAvgX100,
  reviewCount: catalogItem.reviewCount,
};

type RawSummaryRow = {
  id: string;
  slug: string;
  archetype: CatalogArchetype;
  categorySlug: string;
  categoryName: string;
  title: string;
  subtitle: string | null;
  shortDescription: string;
  deity: string | null;
  lifeGoal: CatalogItemSummary["lifeGoal"];
  primaryImageUrl: string | null;
  basePriceInrPaise: number;
  basePriceUsdCents: number | null;
  gstRateBps: number;
  stockQty: number | null;
  archetypeMeta: CatalogItemSummary["archetypeMeta"];
  featured: boolean;
  ratingAvgX100: number;
  reviewCount: number;
};

async function attachVariantCounts(rows: RawSummaryRow[]): Promise<CatalogItemSummary[]> {
  if (rows.length === 0) return [];

  const db = getDb();
  const itemIds = rows.map((row) => row.id);

  const countRows = await db
    .select({
      itemId: catalogVariant.itemId,
      variantCount: sql<number>`count(*)::int`,
    })
    .from(catalogVariant)
    .where(and(inArray(catalogVariant.itemId, itemIds), eq(catalogVariant.active, true)))
    .groupBy(catalogVariant.itemId);

  const countMap = new Map<string, number>();
  for (const row of countRows) {
    countMap.set(row.itemId, Number(row.variantCount ?? 0));
  }

  return rows.map((row) => ({
    ...row,
    archetypeMeta: row.archetypeMeta ?? {},
    variantCount: countMap.get(row.id) ?? 0,
  }));
}

/**
 * Lists active catalog categories ordered by `sortOrder`, with published item counts.
 */
export async function listCategories(archetype?: CatalogArchetype): Promise<CatalogCategoryDto[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const db = getDb();
  const conditions: SQL[] = [eq(catalogCategory.active, true)];

  if (archetype) {
    conditions.push(eq(catalogCategory.archetype, archetype));
  }

  const rows = await db
    .select({
      id: catalogCategory.id,
      slug: catalogCategory.slug,
      name: catalogCategory.name,
      description: catalogCategory.description,
      archetype: catalogCategory.archetype,
      tag: catalogCategory.tag,
      sortOrder: catalogCategory.sortOrder,
      itemCount: sql<number>`count(${catalogItem.id})::int`,
    })
    .from(catalogCategory)
    .leftJoin(
      catalogItem,
      and(eq(catalogItem.categoryId, catalogCategory.id), eq(catalogItem.published, true))
    )
    .where(and(...conditions))
    .groupBy(
      catalogCategory.id,
      catalogCategory.slug,
      catalogCategory.name,
      catalogCategory.description,
      catalogCategory.archetype,
      catalogCategory.tag,
      catalogCategory.sortOrder
    )
    .orderBy(asc(catalogCategory.sortOrder), asc(catalogCategory.name));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    archetype: row.archetype,
    tag: row.tag,
    sortOrder: row.sortOrder,
    itemCount: Number(row.itemCount ?? 0),
  }));
}

/**
 * Queries published catalog items with multi-facet filters, PostgreSQL full-text search
 * (with ILIKE fallback for partial prefix matching), sorting, pagination, and variant counts.
 */
export async function listCatalogItems(
  rawInput?: CatalogQueryInput
): Promise<{ items: CatalogItemSummary[]; total: number; query: CatalogQueryParams }> {
  const query = catalogQuerySchema.parse(rawInput ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, query };
  }

  const db = getDb();
  const conditions: SQL[] = [eq(catalogItem.published, true), eq(catalogCategory.active, true)];

  if (query.archetype) {
    conditions.push(eq(catalogItem.archetype, query.archetype));
  }

  if (query.category) {
    conditions.push(eq(catalogCategory.slug, query.category));
  }

  if (query.goal) {
    conditions.push(eq(catalogItem.lifeGoal, query.goal));
  }

  if (query.deity) {
    const deityPattern = `%${escapeLikePattern(query.deity)}%`;
    conditions.push(
      sql`(lower(coalesce(${catalogItem.deity}, '')) = lower(${query.deity}) OR coalesce(${catalogItem.deity}, '') ILIKE ${deityPattern} ESCAPE '\\')`
    );
  }

  if (query.featured !== undefined) {
    conditions.push(eq(catalogItem.featured, query.featured));
  }

  const searchTerm = query.q?.trim();
  if (searchTerm) {
    const likePattern = `%${escapeLikePattern(searchTerm)}%`;
    const ftsExpression = sql`to_tsvector('english', coalesce(${catalogItem.title}, '') || ' ' || coalesce(${catalogItem.shortDescription}, '') || ' ' || coalesce(${catalogItem.deity}, '') || ' ' || coalesce(${catalogItem.lifeGoal}, ''))`;

    conditions.push(
      sql`(${ftsExpression} @@ plainto_tsquery('english', ${searchTerm}) OR ${catalogItem.title} ILIKE ${likePattern} ESCAPE '\\' OR ${catalogItem.shortDescription} ILIKE ${likePattern} ESCAPE '\\' OR coalesce(${catalogItem.deity}, '') ILIKE ${likePattern} ESCAPE '\\' OR ${catalogCategory.name} ILIKE ${likePattern} ESCAPE '\\')`
    );
  }

  const whereClause = and(...conditions);

  const orderByClauses = (() => {
    switch (query.sort) {
      case "price_asc":
        return [asc(catalogItem.basePriceInrPaise), asc(catalogItem.sortOrder)];
      case "price_desc":
        return [desc(catalogItem.basePriceInrPaise), asc(catalogItem.sortOrder)];
      case "rating":
        return [
          desc(catalogItem.ratingAvgX100),
          desc(catalogItem.reviewCount),
          asc(catalogItem.sortOrder),
        ];
      case "newest":
        return [desc(catalogItem.createdAt), asc(catalogItem.sortOrder)];
      case "featured":
      default:
        return [
          desc(catalogItem.featured),
          asc(catalogItem.sortOrder),
          desc(catalogItem.ratingAvgX100),
        ];
    }
  })();

  const [rows, totalRows] = await Promise.all([
    db
      .select(summarySelectColumns)
      .from(catalogItem)
      .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
      .where(whereClause)
      .orderBy(...orderByClauses)
      .limit(query.limit)
      .offset(query.offset),
    db
      .select({
        total: sql<number>`count(*)::int`,
      })
      .from(catalogItem)
      .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
      .where(whereClause),
  ]);

  const items = await attachVariantCounts(rows);
  const total = Number(totalRows[0]?.total ?? 0);

  return { items, total, query };
}

/**
 * Fetches full detail for a single published catalog item by slug, including active variants
 * ordered by `sortOrder` and published reviews ordered by `createdAt desc`.
 */
export async function getCatalogItemBySlug(slug: string): Promise<CatalogItemDetail | null> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug || !isDatabaseConfigured()) {
    return null;
  }

  const db = getDb();

  const itemRows = await db
    .select({
      ...summarySelectColumns,
      description: catalogItem.description,
      galleryUrls: catalogItem.galleryUrls,
      hsnSacCode: catalogItem.hsnSacCode,
      weightGrams: catalogItem.weightGrams,
      benefits: catalogItem.benefits,
      inclusions: catalogItem.inclusions,
      faqs: catalogItem.faqs,
      metaTitle: catalogItem.metaTitle,
      metaDescription: catalogItem.metaDescription,
    })
    .from(catalogItem)
    .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
    .where(
      and(
        eq(catalogItem.slug, normalizedSlug),
        eq(catalogItem.published, true),
        eq(catalogCategory.active, true)
      )
    )
    .limit(1);

  const itemRow = itemRows[0];
  if (!itemRow) {
    return null;
  }

  const [variantRows, reviewRows] = await Promise.all([
    db
      .select({
        id: catalogVariant.id,
        itemId: catalogVariant.itemId,
        sku: catalogVariant.sku,
        name: catalogVariant.name,
        description: catalogVariant.description,
        priceInrPaise: catalogVariant.priceInrPaise,
        priceUsdCents: catalogVariant.priceUsdCents,
        stockQty: catalogVariant.stockQty,
        durationMinutes: catalogVariant.durationMinutes,
        highlights: catalogVariant.highlights,
        isDefault: catalogVariant.isDefault,
        sortOrder: catalogVariant.sortOrder,
      })
      .from(catalogVariant)
      .where(and(eq(catalogVariant.itemId, itemRow.id), eq(catalogVariant.active, true)))
      .orderBy(asc(catalogVariant.sortOrder), asc(catalogVariant.priceInrPaise)),
    db
      .select({
        id: catalogReview.id,
        authorName: catalogReview.authorName,
        authorLocation: catalogReview.authorLocation,
        rating: catalogReview.rating,
        title: catalogReview.title,
        comment: catalogReview.comment,
        verifiedBooking: catalogReview.verifiedBooking,
        createdAt: catalogReview.createdAt,
      })
      .from(catalogReview)
      .where(and(eq(catalogReview.itemId, itemRow.id), eq(catalogReview.published, true)))
      .orderBy(desc(catalogReview.createdAt)),
  ]);

  const variants: CatalogVariantDto[] = variantRows.map((variant) => ({
    ...variant,
    highlights: variant.highlights ?? [],
  }));

  const reviews: CatalogReviewDto[] = reviewRows.map((review) => ({
    id: review.id,
    authorName: review.authorName,
    authorLocation: review.authorLocation,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    verifiedBooking: review.verifiedBooking,
    createdAt: review.createdAt.toISOString(),
  }));

  return {
    id: itemRow.id,
    slug: itemRow.slug,
    archetype: itemRow.archetype,
    categorySlug: itemRow.categorySlug,
    categoryName: itemRow.categoryName,
    title: itemRow.title,
    subtitle: itemRow.subtitle,
    shortDescription: itemRow.shortDescription,
    deity: itemRow.deity,
    lifeGoal: itemRow.lifeGoal,
    primaryImageUrl: itemRow.primaryImageUrl,
    basePriceInrPaise: itemRow.basePriceInrPaise,
    basePriceUsdCents: itemRow.basePriceUsdCents,
    gstRateBps: itemRow.gstRateBps,
    stockQty: itemRow.stockQty,
    archetypeMeta: itemRow.archetypeMeta ?? {},
    featured: itemRow.featured,
    ratingAvgX100: itemRow.ratingAvgX100,
    reviewCount: itemRow.reviewCount,
    variantCount: variants.length,
    description: itemRow.description,
    galleryUrls: itemRow.galleryUrls ?? [],
    hsnSacCode: itemRow.hsnSacCode,
    weightGrams: itemRow.weightGrams,
    benefits: itemRow.benefits ?? [],
    inclusions: itemRow.inclusions ?? [],
    faqs: itemRow.faqs ?? [],
    metaTitle: itemRow.metaTitle,
    metaDescription: itemRow.metaDescription,
    variants,
    reviews,
  };
}

/**
 * Returns related published offerings prioritizing same category, then same archetype.
 */
export async function getRelatedCatalogItems(
  item: { id: string; archetype: CatalogArchetype; categorySlug: string },
  limit = 3
): Promise<CatalogItemSummary[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const safeLimit = Math.max(1, Math.min(limit, 12));
  const db = getDb();

  const rows = await db
    .select(summarySelectColumns)
    .from(catalogItem)
    .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
    .where(
      and(
        ne(catalogItem.id, item.id),
        eq(catalogItem.published, true),
        eq(catalogCategory.active, true)
      )
    )
    .orderBy(
      sql`CASE WHEN ${catalogCategory.slug} = ${item.categorySlug} THEN 0 WHEN ${catalogItem.archetype} = ${item.archetype} THEN 1 ELSE 2 END`,
      desc(catalogItem.featured),
      desc(catalogItem.ratingAvgX100),
      asc(catalogItem.sortOrder)
    )
    .limit(safeLimit);

  return attachVariantCounts(rows);
}

/**
 * Returns a balanced set of featured offerings distributed across all 3 archetypes.
 */
export async function getFeaturedOfferings(limit = 6): Promise<CatalogItemSummary[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const safeLimit = Math.max(1, Math.min(limit, 24));
  const db = getDb();

  const candidateRows = await db
    .select(summarySelectColumns)
    .from(catalogItem)
    .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
    .where(and(eq(catalogItem.published, true), eq(catalogCategory.active, true)))
    .orderBy(
      desc(catalogItem.featured),
      asc(catalogItem.sortOrder),
      desc(catalogItem.ratingAvgX100)
    )
    .limit(Math.max(safeLimit * 3, 24));

  if (candidateRows.length === 0) {
    return [];
  }

  // Group into featured-first queues per archetype so every archetype gets fair representation
  const featuredBuckets = new Map<CatalogArchetype, RawSummaryRow[]>();
  const fallbackBuckets = new Map<CatalogArchetype, RawSummaryRow[]>();

  for (const archetype of CATALOG_ARCHETYPES) {
    featuredBuckets.set(archetype, []);
    fallbackBuckets.set(archetype, []);
  }

  for (const row of candidateRows) {
    const targetMap = row.featured ? featuredBuckets : fallbackBuckets;
    targetMap.get(row.archetype)?.push(row);
  }

  const selected: RawSummaryRow[] = [];
  const pickRoundRobin = (buckets: Map<CatalogArchetype, RawSummaryRow[]>) => {
    let addedInPass = true;
    while (selected.length < safeLimit && addedInPass) {
      addedInPass = false;
      for (const archetype of CATALOG_ARCHETYPES) {
        if (selected.length >= safeLimit) break;
        const bucket = buckets.get(archetype);
        const nextRow = bucket?.shift();
        if (nextRow) {
          selected.push(nextRow);
          addedInPass = true;
        }
      }
    }
  };

  pickRoundRobin(featuredBuckets);
  if (selected.length < safeLimit) {
    pickRoundRobin(fallbackBuckets);
  }

  return attachVariantCounts(selected);
}

/**
 * Returns distinct, sorted deity names from published items for filter chips.
 */
export async function listAvailableDeities(archetype?: CatalogArchetype): Promise<string[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const db = getDb();
  const conditions: SQL[] = [
    eq(catalogItem.published, true),
    eq(catalogCategory.active, true),
    isNotNull(catalogItem.deity),
  ];

  if (archetype) {
    conditions.push(eq(catalogItem.archetype, archetype));
  }

  const rows = await db
    .selectDistinct({
      deity: catalogItem.deity,
    })
    .from(catalogItem)
    .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
    .where(and(...conditions))
    .orderBy(asc(catalogItem.deity));

  const deities: string[] = [];
  for (const row of rows) {
    const trimmed = row.deity?.trim();
    if (trimmed) {
      deities.push(trimmed);
    }
  }

  return deities;
}
