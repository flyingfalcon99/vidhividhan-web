import crypto from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  catalogCategory,
  catalogItem,
  catalogVariant,
  type CatalogArchetype,
} from "@/db/schema/catalog";
import { wishlistItem } from "@/db/schema/commerce";
import { getEnv } from "@/lib/env";

export interface WishlistItemDto {
  id: string;
  itemId: string;
  slug: string;
  archetype: CatalogArchetype;
  categorySlug: string;
  categoryName: string;
  title: string;
  subtitle: string | null;
  shortDescription: string;
  deity: string | null;
  primaryImageUrl: string | null;
  basePriceInrPaise: number;
  basePriceUsdCents: number | null;
  defaultVariantId: string | null;
  ratingAvgX100: number;
  reviewCount: number;
  createdAt: string;
}

export async function listUserWishlist(userId: string): Promise<WishlistItemDto[]> {
  if (!userId || !getEnv().DATABASE_URL) {
    return [];
  }

  const db = getDb();
  const rows = await db
    .select({
      id: wishlistItem.id,
      itemId: catalogItem.id,
      slug: catalogItem.slug,
      archetype: catalogItem.archetype,
      categorySlug: catalogCategory.slug,
      categoryName: catalogCategory.name,
      title: catalogItem.title,
      subtitle: catalogItem.subtitle,
      shortDescription: catalogItem.shortDescription,
      deity: catalogItem.deity,
      primaryImageUrl: catalogItem.primaryImageUrl,
      basePriceInrPaise: catalogItem.basePriceInrPaise,
      basePriceUsdCents: catalogItem.basePriceUsdCents,
      ratingAvgX100: catalogItem.ratingAvgX100,
      reviewCount: catalogItem.reviewCount,
      createdAt: wishlistItem.createdAt,
    })
    .from(wishlistItem)
    .innerJoin(catalogItem, eq(wishlistItem.itemId, catalogItem.id))
    .innerJoin(catalogCategory, eq(catalogItem.categoryId, catalogCategory.id))
    .where(and(eq(wishlistItem.userId, userId), eq(catalogItem.published, true)))
    .orderBy(desc(wishlistItem.createdAt));

  if (rows.length === 0) {
    return [];
  }

  const itemIds = rows.map((row) => row.itemId);
  const variants = await db
    .select({
      id: catalogVariant.id,
      itemId: catalogVariant.itemId,
      isDefault: catalogVariant.isDefault,
      sortOrder: catalogVariant.sortOrder,
    })
    .from(catalogVariant)
    .where(and(inArray(catalogVariant.itemId, itemIds), eq(catalogVariant.active, true)))
    .orderBy(desc(catalogVariant.isDefault), asc(catalogVariant.sortOrder));

  const defaultVariantByItem = new Map<string, string>();
  for (const variant of variants) {
    if (!defaultVariantByItem.has(variant.itemId)) {
      defaultVariantByItem.set(variant.itemId, variant.id);
    }
  }

  return rows.map((row) => ({
    ...row,
    defaultVariantId: defaultVariantByItem.get(row.itemId) ?? null,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getUserWishlistItemIds(userId: string): Promise<string[]> {
  if (!userId || !getEnv().DATABASE_URL) {
    return [];
  }

  const db = getDb();
  const rows = await db
    .select({ itemId: wishlistItem.itemId })
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, userId))
    .orderBy(desc(wishlistItem.createdAt));

  return rows.map((row) => row.itemId);
}

export async function toggleWishlistItem(
  userId: string,
  itemId: string
): Promise<{ saved: boolean }> {
  if (!getEnv().DATABASE_URL) {
    throw new Error("Database is not configured.");
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: wishlistItem.id })
    .from(wishlistItem)
    .where(and(eq(wishlistItem.userId, userId), eq(wishlistItem.itemId, itemId)))
    .limit(1);

  if (existing) {
    await db.delete(wishlistItem).where(eq(wishlistItem.id, existing.id));
    return { saved: false };
  }

  const [itemRow] = await db
    .select({ id: catalogItem.id })
    .from(catalogItem)
    .where(and(eq(catalogItem.id, itemId), eq(catalogItem.published, true)))
    .limit(1);

  if (!itemRow) {
    throw new Error("Catalog item not found.");
  }

  await db
    .insert(wishlistItem)
    .values({
      id: crypto.randomUUID(),
      userId,
      itemId,
      createdAt: new Date(),
    })
    .onConflictDoNothing();

  return { saved: true };
}
