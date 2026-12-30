import { z } from "zod";
import type { CatalogArchetype } from "@/db/schema/catalog";
import type { CouponDiscountType } from "@/db/schema/commerce";
import type { SupportedCurrency } from "@/lib/utils";

export const CART_COOKIE_NAME = "vv_cart_id";

export const addToCartSchema = z.object({
  itemId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
});

export const updateCartItemSchema = z.object({
  cartItemId: z.string().min(1),
  quantity: z.coerce.number().int().min(0).max(20),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
});

export interface CartLineItemDto {
  id: string;
  itemId: string;
  variantId: string;
  slug: string;
  archetype: CatalogArchetype;
  title: string;
  variantName: string;
  sku: string;
  primaryImageUrl: string | null;
  hsnSacCode: string | null;
  gstRateBps: number;
  weightGrams: number | null;
  quantity: number;
  unitPriceInrPaise: number;
  unitPriceUsdCents: number | null;
  unitDisplayMinor: number;
  unitDisplayFormatted: string;
  lineDisplayMinor: number;
  lineDisplayFormatted: string;
}

export interface AppliedCouponSummary {
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  discountMinor: number;
  discountFormatted: string;
}

export interface CartSummaryDto {
  cartId: string | null;
  currency: SupportedCurrency;
  inrPerUsd: number;
  items: CartLineItemDto[];
  itemCount: number;
  requiresShipping: boolean;
  totalWeightGrams: number;
  subtotalMinor: number;
  subtotalFormatted: string;
  coupon: AppliedCouponSummary | null;
  discountMinor: number;
  discountFormatted: string;
  estimatedTotalMinor: number;
  estimatedTotalFormatted: string;
}
