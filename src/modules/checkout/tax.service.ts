import type { TaxBreakdown } from "@/db/schema/commerce";
import type { SupportedCurrency } from "@/lib/utils";

export const INR_FREE_SHIPPING_THRESHOLD_PAISE = 250_000; // ₹2,500
export const INR_BASE_SHIPPING_PAISE = 9_900; // ₹99 up to 1kg
export const INR_ADDITIONAL_SLAB_PAISE = 5_000; // ₹50 per additional 500g

export const USD_FREE_SHIPPING_THRESHOLD_CENTS = 12_000; // $120
export const USD_BASE_SHIPPING_CENTS = 1_500; // $15 up to 1kg
export const USD_ADDITIONAL_SLAB_CENTS = 600; // $6 per additional 500g

export const BASE_WEIGHT_LIMIT_GRAMS = 1_000;
export const ADDITIONAL_WEIGHT_SLAB_GRAMS = 500;

export interface CalculateShippingInput {
  requiresShipping: boolean;
  totalWeightGrams: number;
  subtotalAfterDiscountMinor: number;
  currency: SupportedCurrency;
}

/**
 * Pure shipping fee calculator (minor units: INR paise or USD cents).
 *
 * - Digital-only orders (`requiresShipping === false`) always return `0`.
 * - INR: Free at ₹2,500+ (`>= 250000` paise); otherwise ₹99 up to 1kg + ₹50 per additional 500g.
 * - USD: Free at $120+ (`>= 12000` cents); otherwise $15 up to 1kg + $6 per additional 500g.
 */
export function calculateShippingMinor(input: CalculateShippingInput): number {
  const { requiresShipping, totalWeightGrams, subtotalAfterDiscountMinor, currency } = input;

  if (!requiresShipping) {
    return 0;
  }

  const safeSubtotal = Math.max(0, Math.round(subtotalAfterDiscountMinor));
  const safeWeight = Math.max(0, Math.round(totalWeightGrams));
  const extraSlabs =
    safeWeight > BASE_WEIGHT_LIMIT_GRAMS
      ? Math.ceil((safeWeight - BASE_WEIGHT_LIMIT_GRAMS) / ADDITIONAL_WEIGHT_SLAB_GRAMS)
      : 0;

  if (currency === "USD") {
    if (safeSubtotal >= USD_FREE_SHIPPING_THRESHOLD_CENTS) {
      return 0;
    }
    return USD_BASE_SHIPPING_CENTS + extraSlabs * USD_ADDITIONAL_SLAB_CENTS;
  }

  if (safeSubtotal >= INR_FREE_SHIPPING_THRESHOLD_PAISE) {
    return 0;
  }

  return INR_BASE_SHIPPING_PAISE + extraSlabs * INR_ADDITIONAL_SLAB_PAISE;
}

export interface TaxLineInput {
  id: string;
  lineTotalMinor: number;
  /** GST rate in basis points (e.g. 1800 = 18%, 500 = 5%, 0 = exempt) */
  gstRateBps: number;
}

export interface LineTaxResult {
  id: string;
  lineTotalMinor: number;
  allocatedDiscountMinor: number;
  taxableMinor: number;
  gstRateBps: number;
  taxMinor: number;
}

export interface CalculateOrderTaxAndTotalsInput {
  lines: TaxLineInput[];
  discountMinor: number;
  shippingMinor: number;
  currency: SupportedCurrency;
  sellerStateCode: string;
  buyerStateCode?: string | null;
}

export interface OrderTaxAndTotalsResult {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  taxBreakdown: TaxBreakdown;
  lineTaxes: LineTaxResult[];
}

/**
 * Pro-rates an integer discount across line totals using largest-remainder rounding
 * so the allocated discounts sum exactly to `effectiveDiscountMinor` and never exceed
 * any individual line's total.
 */
function prorateDiscountAcrossLines(
  lineTotals: number[],
  subtotalMinor: number,
  effectiveDiscountMinor: number
): number[] {
  if (lineTotals.length === 0 || subtotalMinor <= 0 || effectiveDiscountMinor <= 0) {
    return lineTotals.map(() => 0);
  }

  const shares = lineTotals.map((lineTotal, index) => {
    const exact = (lineTotal * effectiveDiscountMinor) / subtotalMinor;
    const base = Math.min(lineTotal, Math.floor(exact));
    return {
      index,
      lineTotal,
      allocated: base,
      fraction: exact - base,
    };
  });

  let remaining = effectiveDiscountMinor - shares.reduce((sum, share) => sum + share.allocated, 0);

  if (remaining > 0) {
    const byFraction = [...shares].sort((a, b) => {
      if (b.fraction !== a.fraction) return b.fraction - a.fraction;
      if (b.lineTotal !== a.lineTotal) return b.lineTotal - a.lineTotal;
      return a.index - b.index;
    });

    for (const share of byFraction) {
      if (remaining <= 0) break;
      if (share.allocated < share.lineTotal) {
        share.allocated += 1;
        remaining -= 1;
      }
    }
  }

  const result = new Array<number>(lineTotals.length);
  for (const share of shares) {
    result[share.index] = share.allocated;
  }
  return result;
}

/**
 * Pure Indian GST & international zero-rated export tax engine (F09).
 *
 * - Pro-rates `discountMinor` across lines before applying per-line `gstRateBps`.
 * - `USD` orders are treated as `ZERO_RATED_EXPORT` (0% GST).
 * - `INR` orders compare `buyerStateCode` vs `sellerStateCode` (case-insensitive):
 *   - Match -> `INTRA_STATE_GST` (50/50 split between CGST and SGST).
 *   - Differ or missing -> `INTER_STATE_GST` (100% IGST).
 */
export function calculateOrderTaxAndTotals(
  input: CalculateOrderTaxAndTotalsInput
): OrderTaxAndTotalsResult {
  const { lines, currency } = input;

  const safeLineTotals = lines.map((line) => Math.max(0, Math.round(line.lineTotalMinor)));
  const subtotalMinor = safeLineTotals.reduce((sum, amount) => sum + amount, 0);
  const discountMinor = Math.min(Math.max(0, Math.round(input.discountMinor)), subtotalMinor);
  const shippingMinor = Math.max(0, Math.round(input.shippingMinor));

  const sellerStateCode = input.sellerStateCode.trim().toUpperCase() || "HR";
  const buyerStateCode = input.buyerStateCode?.trim()
    ? input.buyerStateCode.trim().toUpperCase()
    : null;

  const allocatedDiscounts = prorateDiscountAcrossLines(
    safeLineTotals,
    subtotalMinor,
    discountMinor
  );

  const isZeroRatedExport = currency === "USD";

  const lineTaxes: LineTaxResult[] = lines.map((line, index) => {
    const lineTotalMinor = safeLineTotals[index] ?? 0;
    const allocatedDiscountMinor = allocatedDiscounts[index] ?? 0;
    const taxableMinor = Math.max(0, lineTotalMinor - allocatedDiscountMinor);
    const gstRateBps = Math.max(0, Math.round(line.gstRateBps));
    const taxMinor = isZeroRatedExport ? 0 : Math.round((taxableMinor * gstRateBps) / 10_000);

    return {
      id: line.id,
      lineTotalMinor,
      allocatedDiscountMinor,
      taxableMinor,
      gstRateBps,
      taxMinor,
    };
  });

  const taxMinor = lineTaxes.reduce((sum, line) => sum + line.taxMinor, 0);

  let taxBreakdown: TaxBreakdown;
  if (isZeroRatedExport) {
    taxBreakdown = {
      mode: "ZERO_RATED_EXPORT",
      sellerStateCode,
      buyerStateCode,
      cgstMinor: 0,
      sgstMinor: 0,
      igstMinor: 0,
      totalTaxMinor: 0,
    };
  } else if (buyerStateCode && buyerStateCode === sellerStateCode) {
    const cgstMinor = Math.floor(taxMinor / 2);
    const sgstMinor = taxMinor - cgstMinor;
    taxBreakdown = {
      mode: "INTRA_STATE_GST",
      sellerStateCode,
      buyerStateCode,
      cgstMinor,
      sgstMinor,
      igstMinor: 0,
      totalTaxMinor: taxMinor,
    };
  } else {
    taxBreakdown = {
      mode: "INTER_STATE_GST",
      sellerStateCode,
      buyerStateCode,
      cgstMinor: 0,
      sgstMinor: 0,
      igstMinor: taxMinor,
      totalTaxMinor: taxMinor,
    };
  }

  const totalMinor = subtotalMinor - discountMinor + shippingMinor + taxMinor;

  return {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    taxMinor,
    totalMinor,
    taxBreakdown,
    lineTaxes,
  };
}
