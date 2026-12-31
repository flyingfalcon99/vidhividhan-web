import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  catalogCategory,
  catalogItem,
  catalogVariant,
  type CatalogArchetype,
  type CatalogArchetypeMeta,
  type LifeGoal,
} from "@/db/schema/catalog";
import { orderItem } from "@/db/schema/commerce";
import { getEnv } from "@/lib/env";
import { adminCatalogItemSchema } from "./admin.types";
import { recordAdminAuditLog } from "./audit.service";

export interface AdminActor {
  userId: string;
  role: string;
  email?: string;
  name?: string;
  ipAddress?: string | null;
}

export interface AdminCategoryOption {
  id: string;
  slug: string;
  name: string;
  archetype: CatalogArchetype;
  active: boolean;
  sortOrder: number;
}

export interface AdminCatalogVariantSummary {
  id: string;
  sku: string;
  name: string;
  priceInrPaise: number;
  priceUsdCents: number | null;
  stockQty: number | null;
  isDefault: boolean;
  active: boolean;
}

export interface AdminCatalogItemRow {
  id: string;
  slug: string;
  archetype: CatalogArchetype;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  title: string;
  subtitle: string | null;
  shortDescription: string;
  description: string;
  deity: string | null;
  lifeGoal: LifeGoal | null;
  primaryImageUrl: string | null;
  basePriceInrPaise: number;
  basePriceUsdCents: number | null;
  hsnSacCode: string | null;
  gstRateBps: number;
  weightGrams: number | null;
  stockQty: number | null;
  archetypeMeta: CatalogArchetypeMeta;
  featured: boolean;
  published: boolean;
  commercialApproved: boolean;
  sortOrder: number;
  ratingAvgX100: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
  defaultVariant: AdminCatalogVariantSummary | null;
  variantCount: number;
}

export class CatalogAdminError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, statusCode = 400, code = "CATALOG_ADMIN_ERROR", details?: unknown) {
    super(message);
    this.name = "CatalogAdminError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

const adminCatalogItemUpdateSchema = adminCatalogItemSchema.partial();

const PUBLIC_CATALOG_PATHS = ["/", "/pujas", "/consultations", "/shop", "/astrology"] as const;

function isDatabaseConfigured(): boolean {
  return Boolean(getEnv().DATABASE_URL);
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function extractPgErrorCode(err: unknown): string | null {
  if (!err || typeof err !== "object") return null;
  const record = err as { code?: unknown; cause?: { code?: unknown } };
  if (typeof record.code === "string") return record.code;
  if (record.cause && typeof record.cause.code === "string") return record.cause.code;
  return null;
}

function revalidateCatalogStorefront(slugs: Array<string | null | undefined> = []): void {
  try {
    for (const path of PUBLIC_CATALOG_PATHS) {
      revalidatePath(path);
    }
    for (const slug of slugs) {
      if (!slug) continue;
      revalidatePath(`/pujas/${slug}`);
      revalidatePath(`/consultations/${slug}`);
      revalidatePath(`/shop/${slug}`);
      revalidatePath(`/astrology/${slug}`);
    }
  } catch {
    // Safe fallback when invoked outside a Next.js request context (e.g., tests or scripts)
  }
}

function buildDefaultSku(slug: string, itemId: string): string {
  const cleanSlug = slug
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  const suffix = itemId.replace(/-/g, "").slice(0, 6).toUpperCase();
  return `VV-${cleanSlug || "ITEM"}-${suffix}`;
}

async function hydrateAdminCatalogItems(itemIds?: string[]): Promise<AdminCatalogItemRow[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const db = getDb();
  const baseQuery = db
    .select({
      id: catalogItem.id,
      slug: catalogItem.slug,
      archetype: catalogItem.archetype,
      categoryId: catalogItem.categoryId,
      categoryName: catalogCategory.name,
      categorySlug: catalogCategory.slug,
      title: catalogItem.title,
      subtitle: catalogItem.subtitle,
      shortDescription: catalogItem.shortDescription,
      description: catalogItem.description,
      deity: catalogItem.deity,
      lifeGoal: catalogItem.lifeGoal,
      primaryImageUrl: catalogItem.primaryImageUrl,
      basePriceInrPaise: catalogItem.basePriceInrPaise,
      basePriceUsdCents: catalogItem.basePriceUsdCents,
      hsnSacCode: catalogItem.hsnSacCode,
      gstRateBps: catalogItem.gstRateBps,
      weightGrams: catalogItem.weightGrams,
      stockQty: catalogItem.stockQty,
      archetypeMeta: catalogItem.archetypeMeta,
      featured: catalogItem.featured,
      published: catalogItem.published,
      sortOrder: catalogItem.sortOrder,
      ratingAvgX100: catalogItem.ratingAvgX100,
      reviewCount: catalogItem.reviewCount,
      createdAt: catalogItem.createdAt,
      updatedAt: catalogItem.updatedAt,
    })
    .from(catalogItem)
    .leftJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id));

  const rows =
    itemIds && itemIds.length > 0
      ? await baseQuery
          .where(inArray(catalogItem.id, itemIds))
          .orderBy(desc(catalogItem.updatedAt), asc(catalogItem.title))
      : await baseQuery.orderBy(desc(catalogItem.updatedAt), asc(catalogItem.title));

  if (rows.length === 0) {
    return [];
  }

  const ids = rows.map((row) => row.id);
  const variants = await db
    .select({
      id: catalogVariant.id,
      itemId: catalogVariant.itemId,
      sku: catalogVariant.sku,
      name: catalogVariant.name,
      priceInrPaise: catalogVariant.priceInrPaise,
      priceUsdCents: catalogVariant.priceUsdCents,
      stockQty: catalogVariant.stockQty,
      isDefault: catalogVariant.isDefault,
      active: catalogVariant.active,
      sortOrder: catalogVariant.sortOrder,
    })
    .from(catalogVariant)
    .where(inArray(catalogVariant.itemId, ids))
    .orderBy(
      desc(catalogVariant.isDefault),
      asc(catalogVariant.sortOrder),
      asc(catalogVariant.priceInrPaise)
    );

  const variantMap = new Map<
    string,
    { defaultVariant: AdminCatalogVariantSummary | null; count: number }
  >();
  for (const variant of variants) {
    const existing = variantMap.get(variant.itemId);
    const summary: AdminCatalogVariantSummary = {
      id: variant.id,
      sku: variant.sku,
      name: variant.name,
      priceInrPaise: variant.priceInrPaise,
      priceUsdCents: variant.priceUsdCents,
      stockQty: variant.stockQty,
      isDefault: variant.isDefault,
      active: variant.active,
    };

    if (!existing) {
      variantMap.set(variant.itemId, { defaultVariant: summary, count: 1 });
    } else {
      existing.count += 1;
      if (!existing.defaultVariant?.isDefault && variant.isDefault) {
        existing.defaultVariant = summary;
      }
    }
  }

  return rows.map((row) => {
    const meta = row.archetypeMeta ?? {};
    const variantInfo = variantMap.get(row.id);

    return {
      id: row.id,
      slug: row.slug,
      archetype: row.archetype,
      categoryId: row.categoryId,
      categoryName: row.categoryName ?? "Uncategorized",
      categorySlug: row.categorySlug ?? "",
      title: row.title,
      subtitle: row.subtitle,
      shortDescription: row.shortDescription,
      description: row.description,
      deity: row.deity,
      lifeGoal: row.lifeGoal,
      primaryImageUrl: row.primaryImageUrl,
      basePriceInrPaise: row.basePriceInrPaise,
      basePriceUsdCents: row.basePriceUsdCents,
      hsnSacCode: row.hsnSacCode,
      gstRateBps: row.gstRateBps,
      weightGrams: row.weightGrams,
      stockQty: row.stockQty,
      archetypeMeta: meta,
      featured: row.featured,
      published: row.published,
      commercialApproved: Boolean(meta.commercialApproved),
      sortOrder: row.sortOrder,
      ratingAvgX100: row.ratingAvgX100,
      reviewCount: row.reviewCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      defaultVariant: variantInfo?.defaultVariant ?? null,
      variantCount: variantInfo?.count ?? 0,
    };
  });
}

/**
 * Returns ALL `catalog_item` rows (including unpublished/drafts) joined with
 * category metadata and default variant summary for Admin Catalog management.
 */
export async function listAdminCatalogItems(): Promise<AdminCatalogItemRow[]> {
  return hydrateAdminCatalogItems();
}

/**
 * Returns all `catalog_category` rows for editor dropdowns.
 */
export async function listAdminCategories(): Promise<AdminCategoryOption[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const db = getDb();
  const rows = await db
    .select({
      id: catalogCategory.id,
      slug: catalogCategory.slug,
      name: catalogCategory.name,
      archetype: catalogCategory.archetype,
      active: catalogCategory.active,
      sortOrder: catalogCategory.sortOrder,
    })
    .from(catalogCategory)
    .orderBy(
      asc(catalogCategory.archetype),
      asc(catalogCategory.sortOrder),
      asc(catalogCategory.name)
    );

  return rows;
}

/**
 * Validates and creates a new `catalog_item` + default `catalog_variant` atomically,
 * enforces `commercialApproved` governance for `ASTROLOGY_REPORT`, writes an audit log,
 * and revalidates public storefront catalog paths.
 */
export async function createAdminCatalogItem(
  actor: AdminActor,
  input: unknown
): Promise<AdminCatalogItemRow> {
  const parsed = adminCatalogItemSchema.safeParse(input);
  if (!parsed.success) {
    throw new CatalogAdminError(
      "Invalid catalog item payload.",
      400,
      "VALIDATION_ERROR",
      parsed.error.flatten()
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [categoryRow] = await db
    .select({ id: catalogCategory.id })
    .from(catalogCategory)
    .where(eq(catalogCategory.id, data.categoryId))
    .limit(1);

  if (!categoryRow) {
    throw new CatalogAdminError(
      "Selected catalog category does not exist.",
      400,
      "INVALID_CATEGORY"
    );
  }

  const itemId = crypto.randomUUID();
  const variantId = crypto.randomUUID();
  const now = new Date();

  const archetypeMeta: CatalogArchetypeMeta =
    data.archetype === "ASTROLOGY_REPORT"
      ? { commercialApproved: data.commercialApproved ?? false }
      : data.commercialApproved !== undefined
        ? { commercialApproved: data.commercialApproved }
        : {};

  const variantName = data.defaultVariantName?.trim() || "Standard Offering";
  const variantSku = data.defaultVariantSku?.trim() || buildDefaultSku(data.slug, itemId);

  try {
    await db.transaction(async (tx) => {
      await tx.insert(catalogItem).values({
        id: itemId,
        slug: data.slug,
        archetype: data.archetype,
        categoryId: data.categoryId,
        title: data.title,
        subtitle: normalizeOptionalText(data.subtitle),
        shortDescription: data.shortDescription,
        description: data.description,
        deity: normalizeOptionalText(data.deity),
        lifeGoal: data.lifeGoal ?? null,
        primaryImageUrl: normalizeOptionalText(data.primaryImageUrl),
        basePriceInrPaise: data.basePriceInrPaise,
        basePriceUsdCents: data.basePriceUsdCents ?? null,
        hsnSacCode: normalizeOptionalText(data.hsnSacCode),
        gstRateBps: data.gstRateBps,
        weightGrams: data.weightGrams ?? null,
        stockQty: data.stockQty ?? null,
        archetypeMeta,
        featured: data.featured,
        published: data.published,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(catalogVariant).values({
        id: variantId,
        itemId,
        sku: variantSku,
        name: variantName,
        priceInrPaise: data.basePriceInrPaise,
        priceUsdCents: data.basePriceUsdCents ?? null,
        stockQty: data.stockQty ?? null,
        isDefault: true,
        active: true,
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      });
    });
  } catch (err) {
    if (extractPgErrorCode(err) === "23505") {
      throw new CatalogAdminError(
        "A catalog item with this slug or default variant SKU already exists.",
        409,
        "DUPLICATE_ENTRY"
      );
    }
    throw err;
  }

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CATALOG_ITEM_CREATED",
    entityType: "catalog_item",
    entityId: itemId,
    diff: {
      slug: data.slug,
      title: data.title,
      archetype: data.archetype,
      categoryId: data.categoryId,
      basePriceInrPaise: data.basePriceInrPaise,
      basePriceUsdCents: data.basePriceUsdCents ?? null,
      hsnSacCode: normalizeOptionalText(data.hsnSacCode),
      gstRateBps: data.gstRateBps,
      stockQty: data.stockQty ?? null,
      published: data.published,
      featured: data.featured,
      commercialApproved: archetypeMeta.commercialApproved ?? false,
      defaultVariantSku: variantSku,
    },
    ipAddress: actor.ipAddress ?? null,
  });

  revalidateCatalogStorefront([data.slug]);

  const [created] = await hydrateAdminCatalogItems([itemId]);
  if (!created) {
    throw new CatalogAdminError(
      "Created catalog item could not be reloaded.",
      500,
      "RELOAD_FAILED"
    );
  }
  return created;
}

/**
 * Updates an existing catalog item (supports both full editor payloads and partial quick toggles),
 * syncs the default variant pricing/stock/SKU, logs `CATALOG_ITEM_UPDATED`, and revalidates storefront routes.
 */
export async function updateAdminCatalogItem(
  actor: AdminActor,
  id: string,
  input: unknown
): Promise<AdminCatalogItemRow> {
  const itemId = id.trim();
  if (!itemId) {
    throw new CatalogAdminError("Catalog item ID is required.", 400, "INVALID_ID");
  }

  const parsed = adminCatalogItemUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new CatalogAdminError(
      "Invalid catalog item update payload.",
      400,
      "VALIDATION_ERROR",
      parsed.error.flatten()
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [existing] = await db.select().from(catalogItem).where(eq(catalogItem.id, itemId)).limit(1);

  if (!existing) {
    throw new CatalogAdminError("Catalog item not found.", 404, "NOT_FOUND");
  }

  if (data.categoryId !== undefined && data.categoryId !== existing.categoryId) {
    const [categoryRow] = await db
      .select({ id: catalogCategory.id })
      .from(catalogCategory)
      .where(eq(catalogCategory.id, data.categoryId))
      .limit(1);
    if (!categoryRow) {
      throw new CatalogAdminError(
        "Selected catalog category does not exist.",
        400,
        "INVALID_CATEGORY"
      );
    }
  }

  const nextArchetype = data.archetype ?? existing.archetype;
  const existingMeta: CatalogArchetypeMeta = existing.archetypeMeta ?? {};
  const nextMeta: CatalogArchetypeMeta = { ...existingMeta };

  if (nextArchetype === "ASTROLOGY_REPORT") {
    if (data.commercialApproved !== undefined) {
      nextMeta.commercialApproved = data.commercialApproved;
    } else if (nextMeta.commercialApproved === undefined) {
      nextMeta.commercialApproved = false;
    }
  } else if (data.commercialApproved !== undefined) {
    nextMeta.commercialApproved = data.commercialApproved;
  }

  const now = new Date();
  const updateValues: Partial<typeof catalogItem.$inferInsert> = {
    updatedAt: now,
    archetypeMeta: nextMeta,
  };

  if (data.slug !== undefined) updateValues.slug = data.slug;
  if (data.archetype !== undefined) updateValues.archetype = data.archetype;
  if (data.categoryId !== undefined) updateValues.categoryId = data.categoryId;
  if (data.title !== undefined) updateValues.title = data.title;
  if (data.subtitle !== undefined) updateValues.subtitle = normalizeOptionalText(data.subtitle);
  if (data.shortDescription !== undefined) updateValues.shortDescription = data.shortDescription;
  if (data.description !== undefined) updateValues.description = data.description;
  if (data.deity !== undefined) updateValues.deity = normalizeOptionalText(data.deity);
  if (data.lifeGoal !== undefined) updateValues.lifeGoal = data.lifeGoal ?? null;
  if (data.primaryImageUrl !== undefined) {
    updateValues.primaryImageUrl = normalizeOptionalText(data.primaryImageUrl);
  }
  if (data.basePriceInrPaise !== undefined) updateValues.basePriceInrPaise = data.basePriceInrPaise;
  if (data.basePriceUsdCents !== undefined)
    updateValues.basePriceUsdCents = data.basePriceUsdCents ?? null;
  if (data.hsnSacCode !== undefined)
    updateValues.hsnSacCode = normalizeOptionalText(data.hsnSacCode);
  if (data.gstRateBps !== undefined) updateValues.gstRateBps = data.gstRateBps;
  if (data.weightGrams !== undefined) updateValues.weightGrams = data.weightGrams ?? null;
  if (data.stockQty !== undefined) updateValues.stockQty = data.stockQty ?? null;
  if (data.featured !== undefined) updateValues.featured = data.featured;
  if (data.published !== undefined) updateValues.published = data.published;

  const shouldSyncDefaultVariant =
    data.basePriceInrPaise !== undefined ||
    data.basePriceUsdCents !== undefined ||
    data.stockQty !== undefined ||
    data.defaultVariantName !== undefined ||
    data.defaultVariantSku !== undefined;

  try {
    await db.transaction(async (tx) => {
      await tx.update(catalogItem).set(updateValues).where(eq(catalogItem.id, itemId));

      if (shouldSyncDefaultVariant) {
        const itemVariants = await tx
          .select()
          .from(catalogVariant)
          .where(eq(catalogVariant.itemId, itemId))
          .orderBy(desc(catalogVariant.isDefault), asc(catalogVariant.sortOrder))
          .limit(1);

        const defaultVariant = itemVariants[0];
        if (defaultVariant) {
          const variantUpdate: Partial<typeof catalogVariant.$inferInsert> = {
            updatedAt: now,
          };
          if (data.basePriceInrPaise !== undefined) {
            variantUpdate.priceInrPaise = data.basePriceInrPaise;
          }
          if (data.basePriceUsdCents !== undefined) {
            variantUpdate.priceUsdCents = data.basePriceUsdCents ?? null;
          }
          if (data.stockQty !== undefined) {
            variantUpdate.stockQty = data.stockQty ?? null;
          }
          if (data.defaultVariantName !== undefined) {
            variantUpdate.name = data.defaultVariantName.trim();
          }
          if (data.defaultVariantSku !== undefined) {
            variantUpdate.sku = data.defaultVariantSku.trim();
          }

          await tx
            .update(catalogVariant)
            .set(variantUpdate)
            .where(eq(catalogVariant.id, defaultVariant.id));
        }
      }
    });
  } catch (err) {
    if (extractPgErrorCode(err) === "23505") {
      throw new CatalogAdminError(
        "Slug or default variant SKU conflicts with another catalog offering.",
        409,
        "DUPLICATE_ENTRY"
      );
    }
    throw err;
  }

  const diff: Record<string, unknown> = {
    before: {
      slug: existing.slug,
      title: existing.title,
      basePriceInrPaise: existing.basePriceInrPaise,
      basePriceUsdCents: existing.basePriceUsdCents,
      hsnSacCode: existing.hsnSacCode,
      gstRateBps: existing.gstRateBps,
      stockQty: existing.stockQty,
      published: existing.published,
      featured: existing.featured,
      commercialApproved: Boolean(existingMeta.commercialApproved),
    },
    after: {
      slug: updateValues.slug ?? existing.slug,
      title: updateValues.title ?? existing.title,
      basePriceInrPaise: updateValues.basePriceInrPaise ?? existing.basePriceInrPaise,
      basePriceUsdCents:
        updateValues.basePriceUsdCents !== undefined
          ? updateValues.basePriceUsdCents
          : existing.basePriceUsdCents,
      hsnSacCode:
        updateValues.hsnSacCode !== undefined ? updateValues.hsnSacCode : existing.hsnSacCode,
      gstRateBps: updateValues.gstRateBps ?? existing.gstRateBps,
      stockQty: updateValues.stockQty !== undefined ? updateValues.stockQty : existing.stockQty,
      published: updateValues.published ?? existing.published,
      featured: updateValues.featured ?? existing.featured,
      commercialApproved: Boolean(nextMeta.commercialApproved),
    },
  };

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CATALOG_ITEM_UPDATED",
    entityType: "catalog_item",
    entityId: itemId,
    diff,
    ipAddress: actor.ipAddress ?? null,
  });

  revalidateCatalogStorefront([existing.slug, updateValues.slug]);

  const [updated] = await hydrateAdminCatalogItems([itemId]);
  if (!updated) {
    throw new CatalogAdminError(
      "Updated catalog item could not be reloaded.",
      500,
      "RELOAD_FAILED"
    );
  }
  return updated;
}

/**
 * Safely deletes a catalog item if it has no historical orders, or soft-unpublishes it
 * to preserve historical order integrity — always recording an admin audit log.
 */
export async function deleteAdminCatalogItem(
  actor: AdminActor,
  id: string
): Promise<{ id: string; mode: "deleted" | "unpublished"; slug: string }> {
  const itemId = id.trim();
  if (!itemId) {
    throw new CatalogAdminError("Catalog item ID is required.", 400, "INVALID_ID");
  }

  const db = getDb();

  const [existing] = await db
    .select({
      id: catalogItem.id,
      slug: catalogItem.slug,
      title: catalogItem.title,
      published: catalogItem.published,
      featured: catalogItem.featured,
    })
    .from(catalogItem)
    .where(eq(catalogItem.id, itemId))
    .limit(1);

  if (!existing) {
    throw new CatalogAdminError("Catalog item not found.", 404, "NOT_FOUND");
  }

  const [orderRef] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orderItem)
    .where(eq(orderItem.itemId, itemId));

  const referencedOrderCount = Number(orderRef?.count ?? 0);

  if (referencedOrderCount > 0) {
    await db
      .update(catalogItem)
      .set({
        published: false,
        featured: false,
        updatedAt: new Date(),
      })
      .where(eq(catalogItem.id, itemId));

    await recordAdminAuditLog({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "CATALOG_ITEM_UNPUBLISHED",
      entityType: "catalog_item",
      entityId: itemId,
      diff: {
        mode: "soft_unpublish",
        reason: "referenced_by_orders",
        referencedOrderCount,
        slug: existing.slug,
        title: existing.title,
        previousPublished: existing.published,
      },
      ipAddress: actor.ipAddress ?? null,
    });

    revalidateCatalogStorefront([existing.slug]);

    return { id: itemId, mode: "unpublished", slug: existing.slug };
  }

  await db.delete(catalogItem).where(eq(catalogItem.id, itemId));

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "CATALOG_ITEM_DELETED",
    entityType: "catalog_item",
    entityId: itemId,
    diff: {
      mode: "hard_delete",
      slug: existing.slug,
      title: existing.title,
    },
    ipAddress: actor.ipAddress ?? null,
  });

  revalidateCatalogStorefront([existing.slug]);

  return { id: itemId, mode: "deleted", slug: existing.slug };
}
