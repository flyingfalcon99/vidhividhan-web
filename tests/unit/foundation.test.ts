import { describe, expect, it } from "vitest";
import { resolveCurrencyFromCountry } from "@/lib/utils";
import { ADMIN_PANEL_ROLES, hasRequiredRole } from "@/modules/auth/rbac";
import { getHomePageContent } from "@/modules/cms/cms.service";

describe("Edge Geo-IP Currency Resolution", () => {
  it("resolves India (IN) to INR", () => {
    expect(resolveCurrencyFromCountry("IN")).toBe("INR");
    expect(resolveCurrencyFromCountry("in")).toBe("INR");
    expect(resolveCurrencyFromCountry(" IN ")).toBe("INR");
  });

  it("resolves international countries to USD", () => {
    expect(resolveCurrencyFromCountry("US")).toBe("USD");
    expect(resolveCurrencyFromCountry("GB")).toBe("USD");
    expect(resolveCurrencyFromCountry("CA")).toBe("USD");
    expect(resolveCurrencyFromCountry("AU")).toBe("USD");
  });

  it("defaults safely to INR when country header is missing", () => {
    expect(resolveCurrencyFromCountry(undefined)).toBe("INR");
    expect(resolveCurrencyFromCountry(null)).toBe("INR");
  });
});

describe("RBAC Role Guards", () => {
  it("allows admin, manager, pandit, and astrologer into operations portal", () => {
    expect(hasRequiredRole("admin", ADMIN_PANEL_ROLES)).toBe(true);
    expect(hasRequiredRole("manager", ADMIN_PANEL_ROLES)).toBe(true);
    expect(hasRequiredRole("pandit", ADMIN_PANEL_ROLES)).toBe(true);
    expect(hasRequiredRole("astrologer", ADMIN_PANEL_ROLES)).toBe(true);
  });

  it("blocks regular customers and missing roles from operations portal", () => {
    expect(hasRequiredRole("customer", ADMIN_PANEL_ROLES)).toBe(false);
    expect(hasRequiredRole(null, ADMIN_PANEL_ROLES)).toBe(false);
    expect(hasRequiredRole(undefined, ADMIN_PANEL_ROLES)).toBe(false);
    expect(hasRequiredRole("superuser", ADMIN_PANEL_ROLES)).toBe(false);
  });
});

describe("CMS Service Boundary (Option A → Option E Guardrail)", () => {
  it("returns structured homepage marketing blocks without requiring a live DB", async () => {
    const home = await getHomePageContent();
    expect(home.slug).toBe("home");
    expect(home.blocks.length).toBeGreaterThanOrEqual(3);
    expect(home.blocks.some((b) => b.type === "hero")).toBe(true);
    expect(home.blocks.some((b) => b.type === "categoryGrid")).toBe(true);
  });
});
