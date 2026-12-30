import type { InvoiceLineItemSnapshot, InvoiceTaxMode } from "@/db/schema/invoicing";
import type { SupportedCurrency } from "@/lib/utils";
import { INDIAN_GSTIN_REGEX } from "./invoicing.types";

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30

/**
 * Maps Indian state/UT abbreviations and 2-digit GST state codes to readable names.
 */
export const INDIAN_STATE_NAMES: Record<string, string> = {
  // 2-letter state codes
  AN: "Andaman & Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CG: "Chhattisgarh",
  DD: "Dadra & Nagar Haveli and Daman & Diu",
  DL: "Delhi",
  GA: "Goa",
  GJ: "Gujarat",
  HP: "Himachal Pradesh",
  HR: "Haryana",
  JH: "Jharkhand",
  JK: "Jammu & Kashmir",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MH: "Maharashtra",
  ML: "Meghalaya",
  MN: "Manipur",
  MP: "Madhya Pradesh",
  MZ: "Mizoram",
  NL: "Nagaland",
  OD: "Odisha",
  OR: "Odisha",
  PB: "Punjab",
  PY: "Puducherry",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TN: "Tamil Nadu",
  TR: "Tripura",
  TS: "Telangana",
  UK: "Uttarakhand",
  UP: "Uttar Pradesh",
  WB: "West Bengal",
  // 2-digit statutory GST state codes
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra & Nagar Haveli and Daman & Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman & Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "97": "Other Territory",
  "99": "Centre Jurisdiction",
};

/**
 * Returns the Indian statutory Financial Year string (Apr 1 – Mar 31) in `YY-YY` format.
 * Evaluated in Indian Standard Time (UTC+05:30).
 *
 * Examples:
 * - 2026-03-31 -> "25-26"
 * - 2026-04-01 -> "26-27"
 * - 2027-01-15 -> "26-27"
 */
export function getIndianFinancialYear(date: Date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth(); // 0 = Jan, 2 = Mar, 3 = Apr

  const startYear = month >= 3 ? year : year - 1;
  const endYear = startYear + 1;

  const startShort = String(startYear % 100).padStart(2, "0");
  const endShort = String(endYear % 100).padStart(2, "0");
  return `${startShort}-${endShort}`;
}

/**
 * Formats a statutory sequential invoice number (e.g. `VV/26-27/0001`).
 * Pads to 4 digits and expands naturally past 9999 (`VV/26-27/10000`).
 */
export function formatInvoiceNumber(
  prefix: string,
  financialYear: string,
  sequence: number
): string {
  const normalizedPrefix = prefix.trim().toUpperCase() || "VV";
  const normalizedFy = financialYear.trim();
  const safeSequence = Math.max(1, Math.floor(sequence));
  const paddedSequence = String(safeSequence).padStart(4, "0");
  return `${normalizedPrefix}/${normalizedFy}/${paddedSequence}`;
}

/**
 * Validates a 15-character Indian GSTIN and extracts its 2-digit GST state code.
 */
export function validateIndianGstin(gstin: string): {
  valid: boolean;
  stateCode: string | null;
} {
  const normalized = gstin.trim().toUpperCase();
  if (!INDIAN_GSTIN_REGEX.test(normalized)) {
    return { valid: false, stateCode: null };
  }

  return {
    valid: true,
    stateCode: normalized.slice(0, 2),
  };
}

export interface InvoiceLineInput {
  title: string;
  variantName: string;
  sku: string;
  hsnSacCode: string | null;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor?: number;
  gstRateBps: number;
}

export interface BuildInvoiceLineSnapshotsParams {
  items: InvoiceLineInput[];
  discountMinor: number;
  currency: SupportedCurrency;
  taxMode: InvoiceTaxMode;
}

/**
 * Largest-remainder pro-rata integer discount allocator (matches checkout tax engine).
 */
function prorateDiscount(
  lineTotals: number[],
  subtotalMinor: number,
  effectiveDiscountMinor: number
): number[] {
  if (lineTotals.length === 0 || subtotalMinor <= 0 || effectiveDiscountMinor <= 0) {
    return lineTotals.map(() => 0);
  }

  const shares = lineTotals.map((lineTotal, index) => {
    const exact = (lineTotal * effectiveDiscountMinor) / subtotalMinor;
    const allocated = Math.min(lineTotal, Math.floor(exact));
    return {
      index,
      lineTotal,
      allocated,
      fraction: exact - allocated,
    };
  });

  let remaining = effectiveDiscountMinor - shares.reduce((sum, share) => sum + share.allocated, 0);

  if (remaining > 0) {
    const ranked = [...shares].sort((a, b) => {
      if (b.fraction !== a.fraction) return b.fraction - a.fraction;
      if (b.lineTotal !== a.lineTotal) return b.lineTotal - a.lineTotal;
      return a.index - b.index;
    });

    for (const share of ranked) {
      if (remaining <= 0) break;
      if (share.allocated < share.lineTotal) {
        share.allocated += 1;
        remaining -= 1;
      }
    }
  }

  const allocated = new Array<number>(lineTotals.length);
  for (const share of shares) {
    allocated[share.index] = share.allocated;
  }
  return allocated;
}

/**
 * Builds deterministic statutory invoice line-item snapshots with pro-rated discounts,
 * taxable values, and exact line-level CGST / SGST / IGST balancing to the exact paisa/cent
 * against order totals.
 */
export function buildInvoiceLineSnapshots(
  params: BuildInvoiceLineSnapshotsParams
): InvoiceLineItemSnapshot[] {
  const { items, currency, taxMode } = params;

  if (items.length === 0) {
    return [];
  }

  const grossTotals = items.map((item) => {
    const safeQty = Math.max(0, Math.round(item.quantity));
    const safeUnit = Math.max(0, Math.round(item.unitPriceMinor));
    const gross =
      typeof item.lineTotalMinor === "number"
        ? Math.max(0, Math.round(item.lineTotalMinor))
        : safeUnit * safeQty;
    return gross;
  });

  const subtotalMinor = grossTotals.reduce((sum, amount) => sum + amount, 0);
  const effectiveDiscountMinor = Math.min(
    Math.max(0, Math.round(params.discountMinor)),
    subtotalMinor
  );
  const allocatedDiscounts = prorateDiscount(grossTotals, subtotalMinor, effectiveDiscountMinor);

  const isZeroRated = currency === "USD" || taxMode === "ZERO_RATED_EXPORT";

  // First pass: calculate taxable value & total line tax per row.
  const preliminary = items.map((item, index) => {
    const grossMinor = grossTotals[index] ?? 0;
    const allocatedDiscount = allocatedDiscounts[index] ?? 0;
    const taxableValueMinor = Math.max(0, grossMinor - allocatedDiscount);
    const gstRateBps = isZeroRated ? 0 : Math.max(0, Math.round(item.gstRateBps));
    const lineTaxMinor = isZeroRated ? 0 : Math.round((taxableValueMinor * gstRateBps) / 10_000);

    return {
      item,
      taxableValueMinor,
      gstRateBps,
      lineTaxMinor,
    };
  });

  // For INTRA_STATE_GST, balance odd-paisa remainders across lines so the sum of line
  // CGST equals Math.floor(totalTax / 2) and sum of line SGST equals totalTax - sum(CGST),
  // matching `calculateOrderTaxAndTotals` to the exact paisa.
  let oddLineIndex = 0;

  return preliminary.map(({ item, taxableValueMinor, gstRateBps, lineTaxMinor }) => {
    let cgstMinor = 0;
    let sgstMinor = 0;
    let igstMinor = 0;

    if (!isZeroRated && lineTaxMinor > 0) {
      if (taxMode === "INTRA_STATE_GST") {
        const halfFloor = Math.floor(lineTaxMinor / 2);
        const remainder = lineTaxMinor - halfFloor * 2;
        if (remainder === 1) {
          // Alternate odd paisa: 1st odd -> SGST (+1), 2nd odd -> CGST (+1), etc.
          // Guarantees sum(CGST) === floor(totalTax / 2) and sum(SGST) === ceil(totalTax / 2).
          if (oddLineIndex % 2 === 0) {
            cgstMinor = halfFloor;
            sgstMinor = halfFloor + 1;
          } else {
            cgstMinor = halfFloor + 1;
            sgstMinor = halfFloor;
          }
          oddLineIndex += 1;
        } else {
          cgstMinor = halfFloor;
          sgstMinor = halfFloor;
        }
      } else {
        igstMinor = lineTaxMinor;
      }
    }

    const lineTotalMinor = taxableValueMinor + cgstMinor + sgstMinor + igstMinor;

    return {
      title: item.title,
      variantName: item.variantName,
      sku: item.sku,
      hsnSacCode: item.hsnSacCode ?? null,
      quantity: Math.max(0, Math.round(item.quantity)),
      unitPriceMinor: Math.max(0, Math.round(item.unitPriceMinor)),
      taxableValueMinor,
      gstRateBps,
      cgstMinor,
      sgstMinor,
      igstMinor,
      lineTotalMinor,
    };
  });
}

const ONES = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
] as const;

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
] as const;

function wordsBelow100(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  const ten = Math.floor(n / 10);
  const unit = n % 10;
  return unit > 0 ? `${TENS[ten]}-${ONES[unit]}` : (TENS[ten] ?? "");
}

function wordsBelow1000(n: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(n / 100);
  const remainder = n % 100;

  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`);
  }
  if (remainder > 0) {
    parts.push(wordsBelow100(remainder));
  }
  return parts.join(" ");
}

function numberToIndianWords(n: number): string {
  if (n === 0) return "Zero";

  const parts: string[] = [];
  let remaining = n;

  if (remaining >= 10_000_000) {
    const crores = Math.floor(remaining / 10_000_000);
    parts.push(`${numberToIndianWords(crores)} Crore`);
    remaining %= 10_000_000;
  }
  if (remaining >= 100_000) {
    const lakhs = Math.floor(remaining / 100_000);
    parts.push(`${wordsBelow100(lakhs)} Lakh`);
    remaining %= 100_000;
  }
  if (remaining >= 1_000) {
    const thousands = Math.floor(remaining / 1_000);
    parts.push(`${wordsBelow100(thousands)} Thousand`);
    remaining %= 1_000;
  }
  if (remaining > 0) {
    parts.push(wordsBelow1000(remaining));
  }

  return parts.join(" ");
}

function numberToInternationalWords(n: number): string {
  if (n === 0) return "Zero";

  const parts: string[] = [];
  let remaining = n;

  if (remaining >= 1_000_000_000) {
    const billions = Math.floor(remaining / 1_000_000_000);
    parts.push(`${numberToInternationalWords(billions)} Billion`);
    remaining %= 1_000_000_000;
  }
  if (remaining >= 1_000_000) {
    const millions = Math.floor(remaining / 1_000_000);
    parts.push(`${wordsBelow1000(millions)} Million`);
    remaining %= 1_000_000;
  }
  if (remaining >= 1_000) {
    const thousands = Math.floor(remaining / 1_000);
    parts.push(`${wordsBelow1000(thousands)} Thousand`);
    remaining %= 1_000;
  }
  if (remaining > 0) {
    parts.push(wordsBelow1000(remaining));
  }

  return parts.join(" ");
}

/**
 * Converts a minor-unit currency amount (INR paise or USD cents) into statutory words.
 *
 * Examples:
 * - `(210000, "INR")` -> `"Rupees Two Thousand One Hundred Only"`
 * - `(4500, "USD")`   -> `"US Dollars Forty-Five Only"`
 */
export function amountInWords(minorUnits: number, currency: SupportedCurrency): string {
  const safeMinor = Math.max(0, Math.round(Math.abs(minorUnits)));
  const major = Math.floor(safeMinor / 100);
  const fractional = safeMinor % 100;

  if (currency === "USD") {
    const majorWords = numberToInternationalWords(major);
    if (fractional === 0) {
      return `US Dollars ${majorWords} Only`;
    }
    const centsWords = wordsBelow100(fractional);
    const centUnit = fractional === 1 ? "Cent" : "Cents";
    return `US Dollars ${majorWords} and ${centsWords} ${centUnit} Only`;
  }

  const majorWords = numberToIndianWords(major);
  if (fractional === 0) {
    return `Rupees ${majorWords} Only`;
  }
  const paiseWords = wordsBelow100(fractional);
  const paisaUnit = fractional === 1 ? "Paisa" : "Paise";
  return `Rupees ${majorWords} and ${paiseWords} ${paisaUnit} Only`;
}

/**
 * Formats minor units into ASCII-safe currency strings suitable for built-in PDF Helvetica fonts.
 */
export function formatPdfMoney(minorUnits: number, currency: SupportedCurrency): string {
  const isNegative = minorUnits < 0;
  const absMajor = Math.abs(minorUnits) / 100;
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absMajor);
  const prefix = currency === "INR" ? "INR " : "USD $";
  return `${isNegative ? "-" : ""}${prefix}${formatted}`;
}

export function resolveStateDisplay(stateCode: string | null | undefined): string {
  if (!stateCode) return "Not Specified";
  const normalized = stateCode.trim().toUpperCase();
  const name = INDIAN_STATE_NAMES[normalized];
  return name ? `${name} (${normalized})` : normalized;
}
