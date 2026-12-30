import { z } from "zod";
import {
  CATALOG_ARCHETYPES,
  LIFE_GOALS,
  type CatalogArchetype,
  type CatalogArchetypeMeta,
  type CatalogFaqItem,
  type LifeGoal,
} from "@/db/schema/catalog";
import type { SupportedCurrency } from "@/lib/utils";

export {
  CATALOG_ARCHETYPES,
  LIFE_GOALS,
  type CatalogArchetype,
  type CatalogArchetypeMeta,
  type CatalogFaqItem,
  type LifeGoal,
};

export const CATALOG_SORT_OPTIONS = [
  "featured",
  "price_asc",
  "price_desc",
  "rating",
  "newest",
] as const;

export type CatalogSortOption = (typeof CATALOG_SORT_OPTIONS)[number];

/**
 * Fallback FX rate used during Phase 1 before Phase 2 (F07) live cron FX sync.
 * Keeping `inrPerUsd` as an explicit parameter lets F07 plug in live Redis/DB rates seamlessly.
 */
export const DEFAULT_INR_PER_USD = 85;

export const catalogQuerySchema = z.object({
  archetype: z.enum(CATALOG_ARCHETYPES).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  goal: z.enum(LIFE_GOALS).optional(),
  deity: z.string().trim().min(1).max(80).optional(),
  q: z.string().trim().max(120).optional(),
  sort: z.enum(CATALOG_SORT_OPTIONS).default("featured"),
  featured: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .transform((v) => (typeof v === "boolean" ? v : v === "true" || v === "1"))
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(24),
  offset: z.coerce.number().int().min(0).default(0),
});

export type CatalogQueryInput = z.input<typeof catalogQuerySchema>;
export type CatalogQueryParams = z.output<typeof catalogQuerySchema>;

export interface CatalogCategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  archetype: CatalogArchetype;
  tag: string | null;
  sortOrder: number;
  itemCount?: number;
}

export interface CatalogVariantDto {
  id: string;
  itemId: string;
  sku: string;
  name: string;
  description: string | null;
  priceInrPaise: number;
  priceUsdCents: number | null;
  stockQty: number | null;
  durationMinutes: number | null;
  highlights: string[];
  isDefault: boolean;
  sortOrder: number;
}

export interface CatalogReviewDto {
  id: string;
  authorName: string;
  authorLocation: string | null;
  rating: number;
  title: string | null;
  comment: string;
  verifiedBooking: boolean;
  createdAt: string;
}

export interface CatalogItemSummary {
  id: string;
  slug: string;
  archetype: CatalogArchetype;
  categorySlug: string;
  categoryName: string;
  title: string;
  subtitle: string | null;
  shortDescription: string;
  deity: string | null;
  lifeGoal: LifeGoal | null;
  primaryImageUrl: string | null;
  basePriceInrPaise: number;
  basePriceUsdCents: number | null;
  gstRateBps: number;
  stockQty: number | null;
  archetypeMeta: CatalogArchetypeMeta;
  featured: boolean;
  ratingAvgX100: number;
  reviewCount: number;
  variantCount: number;
}

export interface CatalogItemDetail extends CatalogItemSummary {
  description: string;
  galleryUrls: string[];
  hsnSacCode: string | null;
  weightGrams: number | null;
  benefits: string[];
  inclusions: string[];
  faqs: CatalogFaqItem[];
  metaTitle: string | null;
  metaDescription: string | null;
  variants: CatalogVariantDto[];
  reviews: CatalogReviewDto[];
}

export interface ResolvedDisplayPrice {
  currency: SupportedCurrency;
  minorUnits: number;
  majorAmount: number;
  formatted: string;
  isManualUsdOverride: boolean;
}

export function resolveDisplayPrice(params: {
  priceInrPaise: number;
  priceUsdCents?: number | null;
  currency: SupportedCurrency;
  inrPerUsd?: number;
}): ResolvedDisplayPrice {
  const { priceInrPaise, priceUsdCents, currency, inrPerUsd = DEFAULT_INR_PER_USD } = params;

  if (currency === "USD") {
    if (typeof priceUsdCents === "number" && priceUsdCents > 0) {
      const majorAmount = priceUsdCents / 100;
      return {
        currency: "USD",
        minorUnits: priceUsdCents,
        majorAmount,
        formatted: formatCurrencyMinorUnits(priceUsdCents, "USD"),
        isManualUsdOverride: true,
      };
    }

    // Auto-convert INR paise -> USD rounded cleanly to nearest whole dollar
    const inrMajor = priceInrPaise / 100;
    const usdWhole = Math.max(1, Math.round(inrMajor / inrPerUsd));
    const minorUnits = usdWhole * 100;
    return {
      currency: "USD",
      minorUnits,
      majorAmount: usdWhole,
      formatted: formatCurrencyMinorUnits(minorUnits, "USD"),
      isManualUsdOverride: false,
    };
  }

  const majorAmount = priceInrPaise / 100;
  return {
    currency: "INR",
    minorUnits: priceInrPaise,
    majorAmount,
    formatted: formatCurrencyMinorUnits(priceInrPaise, "INR"),
    isManualUsdOverride: false,
  };
}

export function formatCurrencyMinorUnits(minorUnits: number, currency: SupportedCurrency): string {
  const major = minorUnits / 100;
  const hasFraction = minorUnits % 100 !== 0;

  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    }).format(major);
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(major);
}

export function getArchetypeRouteBase(archetype: CatalogArchetype): string {
  switch (archetype) {
    case "PUJA_RITUAL":
      return "/pujas";
    case "CONSULTATION":
      return "/consultations";
    case "PHYSICAL_PRODUCT":
      return "/shop";
    case "ASTROLOGY_REPORT":
      return "/astrology/reports";
  }
}

export function getCatalogItemHref(archetype: CatalogArchetype, slug: string): string {
  return `${getArchetypeRouteBase(archetype)}/${slug}`;
}

export function getArchetypeLabel(archetype: CatalogArchetype): string {
  switch (archetype) {
    case "PUJA_RITUAL":
      return "Vedic Ritual";
    case "CONSULTATION":
      return "Consultation";
    case "PHYSICAL_PRODUCT":
      return "Sacred Essential";
    case "ASTROLOGY_REPORT":
      return "Astrology Report";
  }
}

export function formatRating(ratingAvgX100: number): string {
  return (ratingAvgX100 / 100).toFixed(1);
}

export const LIFE_GOAL_LABELS: Record<LifeGoal, string> = {
  health: "Health & Healing",
  wealth: "Wealth & Prosperity",
  marriage: "Marriage & Harmony",
  career: "Career & Business",
  education: "Education & Wisdom",
  "dosh-nivaran": "Dosh Nivaran",
  homam: "Vedic Homam / Havan",
  astrology: "Jyotish Astrology",
  vastu: "Vastu Shastra",
  purohit: "Purohit Services",
  samagri: "Pooja Samagri",
};
