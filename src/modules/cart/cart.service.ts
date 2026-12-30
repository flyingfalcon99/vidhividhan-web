import crypto from "node:crypto";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { catalogItem, catalogVariant } from "@/db/schema/catalog";
import { cart, cartItem, fxRate } from "@/db/schema/commerce";
import { getEnv } from "@/lib/env";
import type { SupportedCurrency } from "@/lib/utils";
import {
  DEFAULT_INR_PER_USD,
  formatCurrencyMinorUnits,
  resolveDisplayPrice,
} from "@/modules/catalog/catalog.types";
import { assertAstrologyReportPurchasable } from "@/modules/astrology/astrology-report.service";
import { isSinglePersonSankalpItem } from "@/modules/booking/ritual-rules";
import { unscaleFxRate } from "@/modules/currency/currency.types";
import type { AppliedCouponSummary, CartLineItemDto, CartSummaryDto } from "./cart.types";
import { evaluateCouponDiscount, findCouponByCode } from "./coupon.service";

export const MAX_CART_ITEM_QUANTITY = 20;

export class CartError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CartError";
    this.status = status;
  }
}

export interface CartIdentityParams {
  userId?: string | null;
  sessionToken?: string | null;
  currency: SupportedCurrency;
  inrPerUsd?: number;
}

/**
 * Local FX rate lookup querying the latest `commerce.fx_rate` row with safe fallback
 * to `DEFAULT_INR_PER_USD`, keeping the cart module independently compilable.
 */
async function resolveLatestInrPerUsd(explicitRate?: number): Promise<number> {
  if (typeof explicitRate === "number" && Number.isFinite(explicitRate) && explicitRate > 0) {
    return explicitRate;
  }

  if (!getEnv().DATABASE_URL) {
    return DEFAULT_INR_PER_USD;
  }

  try {
    const db = getDb();
    const [latest] = await db
      .select({ rateScaled: fxRate.rateScaled })
      .from(fxRate)
      .where(and(eq(fxRate.baseCurrency, "USD"), eq(fxRate.quoteCurrency, "INR")))
      .orderBy(desc(fxRate.fetchedAt))
      .limit(1);

    if (latest && latest.rateScaled > 0) {
      const rate = unscaleFxRate(latest.rateScaled);
      if (Number.isFinite(rate) && rate > 0) {
        return rate;
      }
    }
  } catch {
    // Gracefully fall back if fx_rate table is unavailable
  }

  return DEFAULT_INR_PER_USD;
}

function buildEmptyCartSummary(
  cartId: string | null,
  currency: SupportedCurrency,
  inrPerUsd: number
): CartSummaryDto {
  const zeroFormatted = formatCurrencyMinorUnits(0, currency);
  return {
    cartId,
    currency,
    inrPerUsd,
    items: [],
    itemCount: 0,
    requiresShipping: false,
    totalWeightGrams: 0,
    subtotalMinor: 0,
    subtotalFormatted: zeroFormatted,
    coupon: null,
    discountMinor: 0,
    discountFormatted: zeroFormatted,
    estimatedTotalMinor: 0,
    estimatedTotalFormatted: zeroFormatted,
  };
}

/**
 * Resolves the active cart row for a visitor/user.
 * When an authenticated user ALSO carries a guest `vv_cart_id` session token pointing to
 * a guest cart, this automatically merges all guest `cart_item` rows into the user's cart
 * (summing quantities capped at 20) and deletes the guest cart.
 */
async function resolveCartRow(params: {
  userId?: string | null;
  sessionToken?: string | null;
  createIfMissing?: boolean;
}): Promise<{
  cartRow: typeof cart.$inferSelect | null;
  newSessionToken: string | null;
  mergedGuestCart: boolean;
}> {
  const { userId, sessionToken, createIfMissing = false } = params;
  const db = getDb();

  if (userId) {
    const [existingUserCart] = await db.select().from(cart).where(eq(cart.userId, userId)).limit(1);

    const guestCart = sessionToken
      ? ((
          await db
            .select()
            .from(cart)
            .where(and(eq(cart.sessionToken, sessionToken), isNull(cart.userId)))
            .limit(1)
        )[0] ?? null)
      : null;

    if (guestCart) {
      const mergedCart = await db.transaction(async (tx) => {
        const now = new Date();
        let targetCart: typeof cart.$inferSelect;

        if (!existingUserCart) {
          const [created] = await tx
            .insert(cart)
            .values({
              id: crypto.randomUUID(),
              userId,
              sessionToken: null,
              couponCode: guestCart.couponCode,
              createdAt: now,
              updatedAt: now,
            })
            .returning();
          if (!created) {
            throw new CartError("Failed to create user cart during merge.", 500);
          }
          targetCart = created;
        } else if (!existingUserCart.couponCode && guestCart.couponCode) {
          const [updated] = await tx
            .update(cart)
            .set({ couponCode: guestCart.couponCode, updatedAt: now })
            .where(eq(cart.id, existingUserCart.id))
            .returning();
          targetCart = updated ?? existingUserCart;
        } else {
          targetCart = existingUserCart;
        }

        const guestItems = await tx
          .select()
          .from(cartItem)
          .where(eq(cartItem.cartId, guestCart.id));

        if (guestItems.length > 0) {
          const existingItems = await tx
            .select()
            .from(cartItem)
            .where(eq(cartItem.cartId, targetCart.id));

          const byVariantId = new Map(existingItems.map((row) => [row.variantId, row]));

          for (const gItem of guestItems) {
            const match = byVariantId.get(gItem.variantId);
            if (match) {
              const nextQty = Math.min(MAX_CART_ITEM_QUANTITY, match.quantity + gItem.quantity);
              await tx
                .update(cartItem)
                .set({ quantity: nextQty, updatedAt: now })
                .where(eq(cartItem.id, match.id));
            } else {
              await tx.insert(cartItem).values({
                id: crypto.randomUUID(),
                cartId: targetCart.id,
                itemId: gItem.itemId,
                variantId: gItem.variantId,
                quantity: Math.min(MAX_CART_ITEM_QUANTITY, Math.max(1, gItem.quantity)),
                createdAt: now,
                updatedAt: now,
              });
            }
          }
        }

        await tx.delete(cart).where(eq(cart.id, guestCart.id));
        return targetCart;
      });

      return { cartRow: mergedCart, newSessionToken: null, mergedGuestCart: true };
    }

    if (existingUserCart) {
      return { cartRow: existingUserCart, newSessionToken: null, mergedGuestCart: false };
    }

    if (!createIfMissing) {
      return { cartRow: null, newSessionToken: null, mergedGuestCart: false };
    }

    const now = new Date();
    const [created] = await db
      .insert(cart)
      .values({
        id: crypto.randomUUID(),
        userId,
        sessionToken: null,
        couponCode: null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return { cartRow: created ?? null, newSessionToken: null, mergedGuestCart: false };
  }

  // Guest visitor path
  if (sessionToken) {
    const [guestCart] = await db
      .select()
      .from(cart)
      .where(and(eq(cart.sessionToken, sessionToken), isNull(cart.userId)))
      .limit(1);

    if (guestCart) {
      return { cartRow: guestCart, newSessionToken: null, mergedGuestCart: false };
    }
  }

  if (!createIfMissing) {
    return { cartRow: null, newSessionToken: null, mergedGuestCart: false };
  }

  const token = sessionToken || crypto.randomUUID();
  const now = new Date();
  const [created] = await db
    .insert(cart)
    .values({
      id: crypto.randomUUID(),
      userId: null,
      sessionToken: token,
      couponCode: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return {
    cartRow: created ?? null,
    newSessionToken: sessionToken ? null : token,
    mergedGuestCart: false,
  };
}

async function computeCartSummary(
  cartRow: typeof cart.$inferSelect | null,
  currency: SupportedCurrency,
  inrPerUsd: number
): Promise<CartSummaryDto & { subtotalInrPaise: number }> {
  if (!cartRow) {
    return { ...buildEmptyCartSummary(null, currency, inrPerUsd), subtotalInrPaise: 0 };
  }

  const db = getDb();
  const rows = await db
    .select({
      cartItemId: cartItem.id,
      itemId: catalogItem.id,
      variantId: catalogVariant.id,
      slug: catalogItem.slug,
      archetype: catalogItem.archetype,
      title: catalogItem.title,
      variantName: catalogVariant.name,
      sku: catalogVariant.sku,
      primaryImageUrl: catalogItem.primaryImageUrl,
      hsnSacCode: catalogItem.hsnSacCode,
      gstRateBps: catalogItem.gstRateBps,
      weightGrams: catalogItem.weightGrams,
      quantity: cartItem.quantity,
      unitPriceInrPaise: catalogVariant.priceInrPaise,
      unitPriceUsdCents: catalogVariant.priceUsdCents,
    })
    .from(cartItem)
    .innerJoin(catalogItem, eq(cartItem.itemId, catalogItem.id))
    .innerJoin(catalogVariant, eq(cartItem.variantId, catalogVariant.id))
    .where(
      and(
        eq(cartItem.cartId, cartRow.id),
        eq(catalogItem.published, true),
        eq(catalogVariant.active, true)
      )
    )
    .orderBy(asc(cartItem.createdAt));

  if (rows.length === 0) {
    return { ...buildEmptyCartSummary(cartRow.id, currency, inrPerUsd), subtotalInrPaise: 0 };
  }

  let itemCount = 0;
  let requiresShipping = false;
  let totalWeightGrams = 0;
  let subtotalMinor = 0;
  let subtotalInrPaise = 0;

  const items: CartLineItemDto[] = rows.map((row) => {
    const resolvedUnit = resolveDisplayPrice({
      priceInrPaise: row.unitPriceInrPaise,
      priceUsdCents: row.unitPriceUsdCents,
      currency,
      inrPerUsd,
    });

    const lineDisplayMinor = resolvedUnit.minorUnits * row.quantity;
    itemCount += row.quantity;
    subtotalMinor += lineDisplayMinor;
    subtotalInrPaise += row.unitPriceInrPaise * row.quantity;

    if (row.archetype === "PHYSICAL_PRODUCT") {
      requiresShipping = true;
      totalWeightGrams += (row.weightGrams ?? 0) * row.quantity;
    }

    return {
      id: row.cartItemId,
      itemId: row.itemId,
      variantId: row.variantId,
      slug: row.slug,
      archetype: row.archetype,
      title: row.title,
      variantName: row.variantName,
      sku: row.sku,
      primaryImageUrl: row.primaryImageUrl,
      hsnSacCode: row.hsnSacCode,
      gstRateBps: row.gstRateBps,
      weightGrams: row.weightGrams,
      quantity: row.quantity,
      unitPriceInrPaise: row.unitPriceInrPaise,
      unitPriceUsdCents: row.unitPriceUsdCents,
      unitDisplayMinor: resolvedUnit.minorUnits,
      unitDisplayFormatted: resolvedUnit.formatted,
      lineDisplayMinor,
      lineDisplayFormatted: formatCurrencyMinorUnits(lineDisplayMinor, currency),
    };
  });

  let appliedCoupon: AppliedCouponSummary | null = null;
  let discountMinor = 0;

  if (cartRow.couponCode) {
    const couponRow = await findCouponByCode(cartRow.couponCode);
    if (couponRow) {
      const evaluation = evaluateCouponDiscount({
        couponRow,
        subtotalInrPaise,
        subtotalDisplayMinor: subtotalMinor,
        currency,
        inrPerUsd,
      });
      if (evaluation.ok) {
        appliedCoupon = evaluation.applied;
        discountMinor = evaluation.discountMinor;
      }
    }
  }

  const estimatedTotalMinor = Math.max(0, subtotalMinor - discountMinor);

  return {
    cartId: cartRow.id,
    currency,
    inrPerUsd,
    items,
    itemCount,
    requiresShipping,
    totalWeightGrams,
    subtotalMinor,
    subtotalFormatted: formatCurrencyMinorUnits(subtotalMinor, currency),
    coupon: appliedCoupon,
    discountMinor,
    discountFormatted: formatCurrencyMinorUnits(discountMinor, currency),
    estimatedTotalMinor,
    estimatedTotalFormatted: formatCurrencyMinorUnits(estimatedTotalMinor, currency),
    subtotalInrPaise,
  };
}

function stripInternalTotals(
  summary: CartSummaryDto & { subtotalInrPaise: number }
): CartSummaryDto {
  const { subtotalInrPaise: _ignored, ...dto } = summary;
  void _ignored;
  return dto;
}

export async function getCartSummary(params: CartIdentityParams): Promise<CartSummaryDto> {
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  if (!getEnv().DATABASE_URL) {
    return buildEmptyCartSummary(null, params.currency, inrPerUsd);
  }

  const { cartRow } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: false,
  });

  const computed = await computeCartSummary(cartRow, params.currency, inrPerUsd);
  return stripInternalTotals(computed);
}

export async function addCartItem(
  params: CartIdentityParams & {
    itemId: string;
    variantId: string;
    quantity: number;
    itemMeta?: Record<string, unknown> | null;
  }
): Promise<{ cart: CartSummaryDto; sessionToken: string | null }> {
  if (!getEnv().DATABASE_URL) {
    throw new CartError("Database is not configured.", 503);
  }

  const db = getDb();
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  const [variantRow] = await db
    .select({
      variantId: catalogVariant.id,
      itemId: catalogVariant.itemId,
      slug: catalogItem.slug,
      archetype: catalogItem.archetype,
      archetypeMeta: catalogItem.archetypeMeta,
      stockQty: catalogVariant.stockQty,
      variantActive: catalogVariant.active,
      itemPublished: catalogItem.published,
    })
    .from(catalogVariant)
    .innerJoin(catalogItem, eq(catalogVariant.itemId, catalogItem.id))
    .where(and(eq(catalogVariant.id, params.variantId), eq(catalogVariant.itemId, params.itemId)))
    .limit(1);

  if (!variantRow || !variantRow.variantActive || !variantRow.itemPublished) {
    throw new CartError("Selected offering or package is no longer available.", 404);
  }

  // Commercial readiness guard: block draft/unapproved ASTROLOGY_REPORT items from cart
  assertAstrologyReportPurchasable({
    archetype: variantRow.archetype,
    published: variantRow.itemPublished,
    archetypeMeta: variantRow.archetypeMeta,
  });

  if (variantRow.stockQty !== null && variantRow.stockQty <= 0) {
    throw new CartError("This item is currently out of stock.", 400);
  }

  const { cartRow, newSessionToken } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: true,
  });

  if (!cartRow) {
    throw new CartError("Unable to initialize shopping cart.", 500);
  }

  const isSingleSankalp = isSinglePersonSankalpItem({
    slug: variantRow.slug,
    archetypeMeta: variantRow.archetypeMeta,
  });

  const now = new Date();

  if (isSingleSankalp) {
    // Legacy Mahalakshmi Snippet #39 guardrail: deduplicate same Pooja item while preserving other cart items
    await db
      .delete(cartItem)
      .where(and(eq(cartItem.cartId, cartRow.id), eq(cartItem.itemId, params.itemId)));

    await db.insert(cartItem).values({
      id: crypto.randomUUID(),
      cartId: cartRow.id,
      itemId: params.itemId,
      variantId: params.variantId,
      quantity: 1,
      itemMeta: params.itemMeta ?? null,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    const [existingLine] = await db
      .select()
      .from(cartItem)
      .where(and(eq(cartItem.cartId, cartRow.id), eq(cartItem.variantId, params.variantId)))
      .limit(1);

    const desiredQty = (existingLine?.quantity ?? 0) + params.quantity;
    const maxAllowed =
      variantRow.stockQty !== null
        ? Math.min(MAX_CART_ITEM_QUANTITY, variantRow.stockQty)
        : MAX_CART_ITEM_QUANTITY;

    const clampedQty = Math.min(maxAllowed, Math.max(1, desiredQty));

    if (existingLine) {
      await db
        .update(cartItem)
        .set({
          quantity: clampedQty,
          ...(params.itemMeta !== undefined ? { itemMeta: params.itemMeta } : {}),
          updatedAt: now,
        })
        .where(eq(cartItem.id, existingLine.id));
    } else {
      await db.insert(cartItem).values({
        id: crypto.randomUUID(),
        cartId: cartRow.id,
        itemId: params.itemId,
        variantId: params.variantId,
        quantity: clampedQty,
        itemMeta: params.itemMeta ?? null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  await db.update(cart).set({ updatedAt: now }).where(eq(cart.id, cartRow.id));

  const computed = await computeCartSummary(cartRow, params.currency, inrPerUsd);
  return {
    cart: stripInternalTotals(computed),
    sessionToken: params.userId ? null : (newSessionToken ?? cartRow.sessionToken),
  };
}

export async function updateCartItemQuantity(
  params: CartIdentityParams & {
    cartItemId: string;
    quantity: number;
  }
): Promise<CartSummaryDto> {
  if (!getEnv().DATABASE_URL) {
    throw new CartError("Database is not configured.", 503);
  }

  const db = getDb();
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  const { cartRow } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: false,
  });

  if (!cartRow) {
    return buildEmptyCartSummary(null, params.currency, inrPerUsd);
  }

  const [existingLine] = await db
    .select({
      id: cartItem.id,
      variantId: cartItem.variantId,
      stockQty: catalogVariant.stockQty,
    })
    .from(cartItem)
    .innerJoin(catalogVariant, eq(cartItem.variantId, catalogVariant.id))
    .where(and(eq(cartItem.id, params.cartItemId), eq(cartItem.cartId, cartRow.id)))
    .limit(1);

  if (!existingLine) {
    throw new CartError("Cart item not found.", 404);
  }

  const now = new Date();
  if (params.quantity <= 0) {
    await db
      .delete(cartItem)
      .where(and(eq(cartItem.id, params.cartItemId), eq(cartItem.cartId, cartRow.id)));
  } else {
    const maxAllowed =
      existingLine.stockQty !== null
        ? Math.min(MAX_CART_ITEM_QUANTITY, Math.max(0, existingLine.stockQty))
        : MAX_CART_ITEM_QUANTITY;

    if (maxAllowed <= 0) {
      throw new CartError("This item is currently out of stock.", 400);
    }

    const nextQty = Math.min(maxAllowed, params.quantity);
    await db
      .update(cartItem)
      .set({ quantity: nextQty, updatedAt: now })
      .where(and(eq(cartItem.id, params.cartItemId), eq(cartItem.cartId, cartRow.id)));
  }

  await db.update(cart).set({ updatedAt: now }).where(eq(cart.id, cartRow.id));

  const computed = await computeCartSummary(cartRow, params.currency, inrPerUsd);
  return stripInternalTotals(computed);
}

export async function removeCartItem(
  params: CartIdentityParams & { cartItemId: string }
): Promise<CartSummaryDto> {
  if (!getEnv().DATABASE_URL) {
    throw new CartError("Database is not configured.", 503);
  }

  const db = getDb();
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  const { cartRow } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: false,
  });

  if (!cartRow) {
    return buildEmptyCartSummary(null, params.currency, inrPerUsd);
  }

  await db
    .delete(cartItem)
    .where(and(eq(cartItem.id, params.cartItemId), eq(cartItem.cartId, cartRow.id)));

  await db.update(cart).set({ updatedAt: new Date() }).where(eq(cart.id, cartRow.id));

  const computed = await computeCartSummary(cartRow, params.currency, inrPerUsd);
  return stripInternalTotals(computed);
}

export async function applyCouponToCart(
  params: CartIdentityParams & { code: string }
): Promise<
  { ok: true; cart: CartSummaryDto } | { ok: false; error: string; cart: CartSummaryDto }
> {
  if (!getEnv().DATABASE_URL) {
    throw new CartError("Database is not configured.", 503);
  }

  const db = getDb();
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  const { cartRow } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: false,
  });

  const currentSummary = await computeCartSummary(cartRow, params.currency, inrPerUsd);

  if (!cartRow || currentSummary.items.length === 0) {
    return {
      ok: false,
      error: "Add items to your cart before applying a coupon.",
      cart: stripInternalTotals(currentSummary),
    };
  }

  const couponRow = await findCouponByCode(params.code);
  if (!couponRow) {
    return {
      ok: false,
      error: "Coupon code not found. Please check and try again.",
      cart: stripInternalTotals(currentSummary),
    };
  }

  const evaluation = evaluateCouponDiscount({
    couponRow,
    subtotalInrPaise: currentSummary.subtotalInrPaise,
    subtotalDisplayMinor: currentSummary.subtotalMinor,
    currency: params.currency,
    inrPerUsd,
  });

  if (!evaluation.ok) {
    return {
      ok: false,
      error: evaluation.reason,
      cart: stripInternalTotals(currentSummary),
    };
  }

  const now = new Date();
  const [updatedCart] = await db
    .update(cart)
    .set({ couponCode: couponRow.code, updatedAt: now })
    .where(eq(cart.id, cartRow.id))
    .returning();

  const refreshed = await computeCartSummary(updatedCart ?? cartRow, params.currency, inrPerUsd);
  return {
    ok: true,
    cart: stripInternalTotals(refreshed),
  };
}

export async function removeCouponFromCart(params: CartIdentityParams): Promise<CartSummaryDto> {
  if (!getEnv().DATABASE_URL) {
    throw new CartError("Database is not configured.", 503);
  }

  const db = getDb();
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  const { cartRow } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: false,
  });

  if (!cartRow) {
    return buildEmptyCartSummary(null, params.currency, inrPerUsd);
  }

  const [updatedCart] = await db
    .update(cart)
    .set({ couponCode: null, updatedAt: new Date() })
    .where(eq(cart.id, cartRow.id))
    .returning();

  const computed = await computeCartSummary(updatedCart ?? cartRow, params.currency, inrPerUsd);
  return stripInternalTotals(computed);
}

export async function clearCartById(cartId: string): Promise<void> {
  if (!cartId || !getEnv().DATABASE_URL) {
    return;
  }

  const db = getDb();
  await db.delete(cartItem).where(eq(cartItem.cartId, cartId));
  await db.update(cart).set({ couponCode: null, updatedAt: new Date() }).where(eq(cart.id, cartId));
}

export async function clearCart(params: CartIdentityParams): Promise<CartSummaryDto> {
  const inrPerUsd = await resolveLatestInrPerUsd(params.inrPerUsd);

  if (!getEnv().DATABASE_URL) {
    return buildEmptyCartSummary(null, params.currency, inrPerUsd);
  }

  const { cartRow } = await resolveCartRow({
    userId: params.userId,
    sessionToken: params.sessionToken,
    createIfMissing: false,
  });

  if (cartRow) {
    await clearCartById(cartRow.id);
    return buildEmptyCartSummary(cartRow.id, params.currency, inrPerUsd);
  }

  return buildEmptyCartSummary(null, params.currency, inrPerUsd);
}
