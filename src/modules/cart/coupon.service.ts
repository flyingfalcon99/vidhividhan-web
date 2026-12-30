import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { coupon, type CouponDiscountType } from "@/db/schema/commerce";
import { getEnv } from "@/lib/env";
import type { SupportedCurrency } from "@/lib/utils";
import { DEFAULT_INR_PER_USD, formatCurrencyMinorUnits } from "@/modules/catalog/catalog.types";
import type { AppliedCouponSummary } from "./cart.types";

export interface CouponRecord {
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minSubtotalInrPaise: number;
  maxDiscountInrPaise: number | null;
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  active: boolean;
}

export interface EvaluateCouponParams {
  couponRow: CouponRecord;
  subtotalInrPaise: number;
  subtotalDisplayMinor: number;
  currency: SupportedCurrency;
  inrPerUsd?: number;
  now?: Date;
}

export type EvaluateCouponResult =
  | { ok: true; discountMinor: number; applied: AppliedCouponSummary }
  | { ok: false; reason: string };

/**
 * Converts an INR paise amount into minor units of the target display currency.
 * Since 1 INR = 100 paise and 1 USD = 100 cents, dividing INR paise by `inrPerUsd`
 * directly yields exact USD cents.
 */
function convertInrPaiseToDisplayMinor(
  inrPaise: number,
  currency: SupportedCurrency,
  inrPerUsd: number
): number {
  if (currency === "INR") {
    return Math.max(0, Math.round(inrPaise));
  }
  const safeRate = inrPerUsd > 0 ? inrPerUsd : DEFAULT_INR_PER_USD;
  return Math.max(0, Math.round(inrPaise / safeRate));
}

/**
 * Pure coupon evaluator — validates eligibility windows, redemption caps, minimum
 * INR subtotal thresholds, and computes currency-adjusted discounts safely clamped
 * to the cart's display subtotal.
 */
export function evaluateCouponDiscount(params: EvaluateCouponParams): EvaluateCouponResult {
  const {
    couponRow,
    subtotalInrPaise,
    subtotalDisplayMinor,
    currency,
    inrPerUsd = DEFAULT_INR_PER_USD,
    now = new Date(),
  } = params;

  if (!couponRow.active) {
    return { ok: false, reason: "This coupon is no longer active." };
  }

  if (couponRow.startsAt && now < couponRow.startsAt) {
    return { ok: false, reason: "This coupon is not active yet." };
  }

  if (couponRow.expiresAt && now > couponRow.expiresAt) {
    return { ok: false, reason: "This coupon has expired." };
  }

  if (couponRow.maxUses !== null && couponRow.usedCount >= couponRow.maxUses) {
    return { ok: false, reason: "This coupon has reached its maximum usage limit." };
  }

  if (subtotalInrPaise <= 0 || subtotalDisplayMinor <= 0) {
    return { ok: false, reason: "Add items to your cart before applying a coupon." };
  }

  if (couponRow.minSubtotalInrPaise > 0 && subtotalInrPaise < couponRow.minSubtotalInrPaise) {
    const minDisplayMinor = convertInrPaiseToDisplayMinor(
      couponRow.minSubtotalInrPaise,
      currency,
      inrPerUsd
    );
    const minFormatted = formatCurrencyMinorUnits(minDisplayMinor, currency);
    return {
      ok: false,
      reason: `Minimum order value of ${minFormatted} is required for ${couponRow.code}.`,
    };
  }

  let rawDiscountMinor = 0;

  if (couponRow.discountType === "PERCENTAGE") {
    const pct = Math.max(0, Math.min(100, couponRow.discountValue));
    rawDiscountMinor = Math.round((subtotalDisplayMinor * pct) / 100);

    if (couponRow.maxDiscountInrPaise !== null && couponRow.maxDiscountInrPaise > 0) {
      const capMinor = convertInrPaiseToDisplayMinor(
        couponRow.maxDiscountInrPaise,
        currency,
        inrPerUsd
      );
      rawDiscountMinor = Math.min(rawDiscountMinor, capMinor);
    }
  } else {
    // FLAT_MINOR: stored in INR paise, converted cleanly for USD carts
    rawDiscountMinor = convertInrPaiseToDisplayMinor(couponRow.discountValue, currency, inrPerUsd);
  }

  const discountMinor = Math.max(0, Math.min(rawDiscountMinor, subtotalDisplayMinor));

  return {
    ok: true,
    discountMinor,
    applied: {
      code: couponRow.code,
      description: couponRow.description,
      discountType: couponRow.discountType,
      discountValue: couponRow.discountValue,
      discountMinor,
      discountFormatted: formatCurrencyMinorUnits(discountMinor, currency),
    },
  };
}

/**
 * Looks up a coupon by code (case-insensitive, trimmed).
 */
export async function findCouponByCode(code: string) {
  const normalized = code.trim().toUpperCase();
  if (!normalized || !getEnv().DATABASE_URL) {
    return null;
  }

  const db = getDb();
  const [found] = await db
    .select()
    .from(coupon)
    .where(sql`upper(${coupon.code}) = ${normalized}`)
    .limit(1);

  return found ?? null;
}
