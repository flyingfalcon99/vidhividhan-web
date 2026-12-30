import { describe, expect, it } from "vitest";
import {
  DEFAULT_INR_PER_USD,
  catalogQuerySchema,
  formatRating,
  getArchetypeLabel,
  getArchetypeRouteBase,
  getCatalogItemHref,
  resolveDisplayPrice,
} from "@/modules/catalog/catalog.types";

describe("resolveDisplayPrice", () => {
  describe("INR pricing", () => {
    it("formats whole rupees cleanly without decimal places", () => {
      const price = resolveDisplayPrice({
        priceInrPaise: 210000,
        currency: "INR",
      });

      expect(price).toEqual({
        currency: "INR",
        minorUnits: 210000,
        majorAmount: 2100,
        formatted: "₹2,100",
        isManualUsdOverride: false,
      });
    });

    it("formats fractional paise with two decimal places", () => {
      const price = resolveDisplayPrice({
        priceInrPaise: 210050,
        currency: "INR",
      });

      expect(price).toEqual({
        currency: "INR",
        minorUnits: 210050,
        majorAmount: 2100.5,
        formatted: "₹2,100.50",
        isManualUsdOverride: false,
      });
    });

    it("ignores priceUsdCents when displaying INR", () => {
      const price = resolveDisplayPrice({
        priceInrPaise: 510000,
        priceUsdCents: 9900,
        currency: "INR",
      });

      expect(price.currency).toBe("INR");
      expect(price.minorUnits).toBe(510000);
      expect(price.majorAmount).toBe(5100);
      expect(price.formatted).toBe("₹5,100");
      expect(price.isManualUsdOverride).toBe(false);
    });
  });

  describe("USD manual override pricing", () => {
    it("uses exact whole-dollar manual USD override when priceUsdCents is provided", () => {
      const price = resolveDisplayPrice({
        priceInrPaise: 210000,
        priceUsdCents: 3500,
        currency: "USD",
      });

      expect(price).toEqual({
        currency: "USD",
        minorUnits: 3500,
        majorAmount: 35,
        formatted: "$35",
        isManualUsdOverride: true,
      });
    });

    it("preserves exact cents on manual USD override", () => {
      const price = resolveDisplayPrice({
        priceInrPaise: 210000,
        priceUsdCents: 3575,
        currency: "USD",
      });

      expect(price).toEqual({
        currency: "USD",
        minorUnits: 3575,
        majorAmount: 35.75,
        formatted: "$35.75",
        isManualUsdOverride: true,
      });
    });
  });

  describe("USD auto-conversion fallback", () => {
    it("converts INR to whole USD dollars using DEFAULT_INR_PER_USD when no override exists", () => {
      expect(DEFAULT_INR_PER_USD).toBe(85);

      // ₹2,100 / 85 = 24.705... -> rounds to $25
      const price = resolveDisplayPrice({
        priceInrPaise: 210000,
        priceUsdCents: null,
        currency: "USD",
      });

      expect(price).toEqual({
        currency: "USD",
        minorUnits: 2500,
        majorAmount: 25,
        formatted: "$25",
        isManualUsdOverride: false,
      });
    });

    it("falls back to auto-conversion when priceUsdCents is 0 or undefined", () => {
      // ₹1,700 / 85 = 20 exactly -> $20
      const fromZero = resolveDisplayPrice({
        priceInrPaise: 170000,
        priceUsdCents: 0,
        currency: "USD",
      });
      const fromUndefined = resolveDisplayPrice({
        priceInrPaise: 170000,
        currency: "USD",
      });

      expect(fromZero).toEqual({
        currency: "USD",
        minorUnits: 2000,
        majorAmount: 20,
        formatted: "$20",
        isManualUsdOverride: false,
      });
      expect(fromUndefined).toEqual(fromZero);
    });

    it("uses custom inrPerUsd FX rate with whole-dollar rounding", () => {
      // ₹2,100 / 100 = $21
      const exact = resolveDisplayPrice({
        priceInrPaise: 210000,
        currency: "USD",
        inrPerUsd: 100,
      });
      expect(exact).toEqual({
        currency: "USD",
        minorUnits: 2100,
        majorAmount: 21,
        formatted: "$21",
        isManualUsdOverride: false,
      });

      // ₹2,140 / 100 = 21.4 -> rounds down to $21
      const roundedDown = resolveDisplayPrice({
        priceInrPaise: 214000,
        currency: "USD",
        inrPerUsd: 100,
      });
      expect(roundedDown.majorAmount).toBe(21);
      expect(roundedDown.minorUnits).toBe(2100);
      expect(roundedDown.formatted).toBe("$21");
      expect(roundedDown.isManualUsdOverride).toBe(false);

      // ₹2,160 / 100 = 21.6 -> rounds up to $22
      const roundedUp = resolveDisplayPrice({
        priceInrPaise: 216000,
        currency: "USD",
        inrPerUsd: 100,
      });
      expect(roundedUp.majorAmount).toBe(22);
      expect(roundedUp.minorUnits).toBe(2200);
      expect(roundedUp.formatted).toBe("$22");
      expect(roundedUp.isManualUsdOverride).toBe(false);
    });

    it("enforces a minimum of $1 on very small INR amounts", () => {
      // ₹10 / 85 = 0.117 -> clamped to $1
      const small = resolveDisplayPrice({
        priceInrPaise: 1000,
        currency: "USD",
      });

      expect(small).toEqual({
        currency: "USD",
        minorUnits: 100,
        majorAmount: 1,
        formatted: "$1",
        isManualUsdOverride: false,
      });

      const zero = resolveDisplayPrice({
        priceInrPaise: 0,
        currency: "USD",
      });
      expect(zero.majorAmount).toBe(1);
      expect(zero.minorUnits).toBe(100);
      expect(zero.formatted).toBe("$1");
      expect(zero.isManualUsdOverride).toBe(false);
    });
  });
});

describe("catalogQuerySchema", () => {
  it("applies defaults when given an empty query", () => {
    const parsed = catalogQuerySchema.parse({});

    expect(parsed).toEqual({
      archetype: undefined,
      category: undefined,
      goal: undefined,
      deity: undefined,
      q: undefined,
      sort: "featured",
      featured: undefined,
      limit: 24,
      offset: 0,
    });
  });

  it("parses valid filters and coerces numeric pagination strings", () => {
    const parsed = catalogQuerySchema.parse({
      archetype: "PUJA_RITUAL",
      category: "  dosh-nivaran-pujas  ",
      goal: "health",
      deity: " Lord Shiva ",
      q: "  Mahamrityunjaya  ",
      sort: "price_asc",
      featured: "true",
      limit: "12",
      offset: "24",
    });

    expect(parsed).toEqual({
      archetype: "PUJA_RITUAL",
      category: "dosh-nivaran-pujas",
      goal: "health",
      deity: "Lord Shiva",
      q: "Mahamrityunjaya",
      sort: "price_asc",
      featured: true,
      limit: 12,
      offset: 24,
    });
  });

  it("coerces boolean and string values for featured", () => {
    expect(catalogQuerySchema.parse({ featured: true }).featured).toBe(true);
    expect(catalogQuerySchema.parse({ featured: false }).featured).toBe(false);
    expect(catalogQuerySchema.parse({ featured: "true" }).featured).toBe(true);
    expect(catalogQuerySchema.parse({ featured: "1" }).featured).toBe(true);
    expect(catalogQuerySchema.parse({ featured: "false" }).featured).toBe(false);
    expect(catalogQuerySchema.parse({ featured: "0" }).featured).toBe(false);

    expect(catalogQuerySchema.safeParse({ featured: "yes" }).success).toBe(false);
  });

  it("rejects invalid archetype, sort, goal, and out-of-range pagination values", () => {
    expect(catalogQuerySchema.safeParse({ archetype: "INVALID_TYPE" }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ sort: "popular" }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ goal: "unknown-goal" }).success).toBe(false);

    expect(catalogQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ limit: -5 }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ limit: 51 }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ limit: 12.5 }).success).toBe(false);

    expect(catalogQuerySchema.safeParse({ offset: -1 }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ category: "   " }).success).toBe(false);
    expect(catalogQuerySchema.safeParse({ deity: "" }).success).toBe(false);
  });
});

describe("Catalog Routing & Formatting Helpers", () => {
  it("maps each archetype to its storefront route base", () => {
    expect(getArchetypeRouteBase("PUJA_RITUAL")).toBe("/pujas");
    expect(getArchetypeRouteBase("CONSULTATION")).toBe("/consultations");
    expect(getArchetypeRouteBase("PHYSICAL_PRODUCT")).toBe("/shop");
  });

  it("builds full item hrefs from archetype and slug", () => {
    expect(getCatalogItemHref("PUJA_RITUAL", "mahamrityunjaya-jaap")).toBe(
      "/pujas/mahamrityunjaya-jaap"
    );
    expect(getCatalogItemHref("CONSULTATION", "vedic-kundali-analysis")).toBe(
      "/consultations/vedic-kundali-analysis"
    );
    expect(getCatalogItemHref("PHYSICAL_PRODUCT", "panchmukhi-rudraksha-mala")).toBe(
      "/shop/panchmukhi-rudraksha-mala"
    );
  });

  it("returns human-readable labels for each archetype", () => {
    expect(getArchetypeLabel("PUJA_RITUAL")).toBe("Vedic Ritual");
    expect(getArchetypeLabel("CONSULTATION")).toBe("Consultation");
    expect(getArchetypeLabel("PHYSICAL_PRODUCT")).toBe("Sacred Essential");
  });

  it("formats x100 ratings to one decimal place", () => {
    expect(formatRating(490)).toBe("4.9");
    expect(formatRating(500)).toBe("5.0");
    expect(formatRating(474)).toBe("4.7");
    expect(formatRating(476)).toBe("4.8");
    expect(formatRating(0)).toBe("0.0");
  });
});
