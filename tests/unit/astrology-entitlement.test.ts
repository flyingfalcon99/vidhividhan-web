import { describe, expect, it } from "vitest";
import { ProkeralaAstrologyProvider } from "@/lib/adapters/astrology.adapter";
import {
  AstrologyError,
  assertAstrologyReportPurchasable,
  evaluateEntitlementDownloadAccess,
} from "@/modules/astrology/astrology-report.service";
import { renderAstrologyReportPdfBuffer } from "@/modules/astrology/report-pdf";

describe("Track 3C — ProkeralaAstrologyProvider (Sandbox Deterministic Engine)", () => {
  const provider = new ProkeralaAstrologyProvider({
    clientId: "",
    clientSecret: "",
    mode: "sandbox",
  });

  const sampleBirthInput = {
    fullName: "Aarav Sharma",
    dob: "1992-08-15",
    tob: "07:35",
    pob: "Varanasi, India",
    timezone: "Asia/Kolkata",
    latitude: 25.3176,
    longitude: 82.9739,
  };

  it("generates deterministic D1/D9/D10 charts, 9 planets, and Vimshottari Dasha in NORTH_INDIAN style", async () => {
    const first = await provider.generateVedicChart({
      ...sampleBirthInput,
      chartStyle: "NORTH_INDIAN",
    });
    const second = await provider.generateVedicChart({
      ...sampleBirthInput,
      chartStyle: "NORTH_INDIAN",
    });

    expect(first.provider).toBe("prokerala");
    expect(first.mode).toBe("sandbox");
    expect(first.chartStyle).toBe("NORTH_INDIAN");
    expect(first.planets).toHaveLength(9);
    expect(first.divisionalCharts.d1.code).toBe("D1");
    expect(first.divisionalCharts.d1.houses).toHaveLength(12);
    expect(first.divisionalCharts.d9.code).toBe("D9");
    expect(first.divisionalCharts.d9.houses).toHaveLength(12);
    expect(first.divisionalCharts.d10.code).toBe("D10");
    expect(first.divisionalCharts.d10.houses).toHaveLength(12);
    expect(first.vimshottariDasha.length).toBeGreaterThanOrEqual(6);

    // Deterministic planetary & divisional calculations across calls
    expect(first.ascendant).toBe(second.ascendant);
    expect(first.moonSign).toBe(second.moonSign);
    expect(first.nakshatra).toBe(second.nakshatra);
    expect(first.planets).toEqual(second.planets);
    expect(first.divisionalCharts).toEqual(second.divisionalCharts);
    expect(first.vimshottariDasha).toEqual(second.vimshottariDasha);
  });

  it("generates identical planetary astronomy with SOUTH_INDIAN style selected", async () => {
    const north = await provider.generateVedicChart({
      ...sampleBirthInput,
      chartStyle: "NORTH_INDIAN",
    });
    const south = await provider.generateVedicChart({
      ...sampleBirthInput,
      chartStyle: "SOUTH_INDIAN",
    });

    expect(south.chartStyle).toBe("SOUTH_INDIAN");
    expect(south.planets).toHaveLength(9);
    expect(south.planets).toEqual(north.planets);
    expect(south.divisionalCharts.d1.houses).toHaveLength(12);
    expect(south.divisionalCharts.d9.houses).toHaveLength(12);
    expect(south.divisionalCharts.d10.houses).toHaveLength(12);
    expect(south.vimshottariDasha).toEqual(north.vimshottariDasha);
  });
});

describe("Track 3C — Commercial Readiness Guard (assertAstrologyReportPurchasable)", () => {
  it("blocks unpublished ASTROLOGY_REPORT items with 403 REPORT_DRAFT_BLOCKED", () => {
    expect(() =>
      assertAstrologyReportPurchasable({
        archetype: "ASTROLOGY_REPORT",
        published: false,
        archetypeMeta: { commercialApproved: true },
      })
    ).toThrowError(AstrologyError);

    try {
      assertAstrologyReportPurchasable({
        archetype: "ASTROLOGY_REPORT",
        published: false,
        archetypeMeta: { commercialApproved: true },
      });
    } catch (err) {
      expect(err).toBeInstanceOf(AstrologyError);
      expect((err as AstrologyError).statusCode).toBe(403);
      expect((err as AstrologyError).code).toBe("REPORT_DRAFT_BLOCKED");
    }
  });

  it("blocks published ASTROLOGY_REPORT items when commercialApproved is explicitly false", () => {
    try {
      assertAstrologyReportPurchasable({
        archetype: "ASTROLOGY_REPORT",
        published: true,
        archetypeMeta: { commercialApproved: false },
      });
      expect.unreachable("Should have thrown REPORT_DRAFT_BLOCKED");
    } catch (err) {
      expect(err).toBeInstanceOf(AstrologyError);
      expect((err as AstrologyError).statusCode).toBe(403);
      expect((err as AstrologyError).code).toBe("REPORT_DRAFT_BLOCKED");
    }
  });

  it("permits published and commercially approved ASTROLOGY_REPORT items", () => {
    expect(() =>
      assertAstrologyReportPurchasable({
        archetype: "ASTROLOGY_REPORT",
        published: true,
        archetypeMeta: { commercialApproved: true, reportType: "JANAM_KUNDLI" },
      })
    ).not.toThrow();
  });

  it("ignores non-ASTROLOGY_REPORT archetypes", () => {
    expect(() =>
      assertAstrologyReportPurchasable({
        archetype: "PUJA_RITUAL",
        published: false,
        archetypeMeta: { commercialApproved: false },
      })
    ).not.toThrow();
  });
});

describe("Track 3C — Strict Entitlement Gate (evaluateEntitlementDownloadAccess)", () => {
  it("rejects non-owners who are not admin/manager with 403 FORBIDDEN", () => {
    try {
      evaluateEntitlementDownloadAccess({
        entitlementUserId: "user-owner-1",
        entitlementStatus: "READY",
        orderStatus: "PAID",
        requester: { userId: "user-other-2", role: "user" },
      });
      expect.unreachable("Should have thrown 403 FORBIDDEN");
    } catch (err) {
      expect(err).toBeInstanceOf(AstrologyError);
      expect((err as AstrologyError).statusCode).toBe(403);
      expect((err as AstrologyError).code).toBe("FORBIDDEN");
    }
  });

  it("rejects unpaid parent orders with 403 ORDER_NOT_PAID", () => {
    for (const unpaidStatus of ["PENDING_PAYMENT", "CANCELLED", "REFUNDED"] as const) {
      try {
        evaluateEntitlementDownloadAccess({
          entitlementUserId: "user-owner-1",
          entitlementStatus: "READY",
          orderStatus: unpaidStatus,
          requester: { userId: "user-owner-1", role: "user" },
        });
        expect.unreachable(`Should have rejected order status ${unpaidStatus}`);
      } catch (err) {
        expect(err).toBeInstanceOf(AstrologyError);
        expect((err as AstrologyError).statusCode).toBe(403);
        expect((err as AstrologyError).code).toBe("ORDER_NOT_PAID");
      }
    }
  });

  it("rejects REVOKED, PENDING_GENERATION, and FAILED entitlements with 409 REPORT_NOT_READY", () => {
    for (const badStatus of ["REVOKED", "PENDING_GENERATION", "FAILED"] as const) {
      try {
        evaluateEntitlementDownloadAccess({
          entitlementUserId: "user-owner-1",
          entitlementStatus: badStatus,
          orderStatus: "PAID",
          requester: { userId: "user-owner-1", role: "user" },
        });
        expect.unreachable(`Should have rejected entitlement status ${badStatus}`);
      } catch (err) {
        expect(err).toBeInstanceOf(AstrologyError);
        expect((err as AstrologyError).statusCode).toBe(409);
        expect((err as AstrologyError).code).toBe("REPORT_NOT_READY");
      }
    }
  });

  it("permits verified owner with paid order and READY entitlement", () => {
    for (const paidStatus of ["PAID", "PROCESSING", "FULFILLED"] as const) {
      expect(() =>
        evaluateEntitlementDownloadAccess({
          entitlementUserId: "user-owner-1",
          entitlementStatus: "READY",
          orderStatus: paidStatus,
          requester: { userId: "user-owner-1", role: "user" },
        })
      ).not.toThrow();
    }
  });

  it("permits admin and manager staff to access paid READY reports", () => {
    expect(() =>
      evaluateEntitlementDownloadAccess({
        entitlementUserId: "user-owner-1",
        entitlementStatus: "READY",
        orderStatus: "FULFILLED",
        requester: { userId: "staff-admin-9", role: "admin" },
      })
    ).not.toThrow();

    expect(() =>
      evaluateEntitlementDownloadAccess({
        entitlementUserId: "user-owner-1",
        entitlementStatus: "READY",
        orderStatus: "PAID",
        requester: { userId: "staff-mgr-8", role: "manager" },
      })
    ).not.toThrow();
  });
});

describe("Track 3C — Branded Commercial PDF Renderer (renderAstrologyReportPdfBuffer)", () => {
  it("renders a valid %PDF- binary buffer greater than 1000 bytes", async () => {
    const provider = new ProkeralaAstrologyProvider({
      clientId: "",
      clientSecret: "",
      mode: "sandbox",
    });

    const birthInput = {
      dob: "1994-11-22",
      tob: "14:15",
      pob: "Jaipur, Rajasthan, India",
      timezone: "Asia/Kolkata",
      latitude: 26.9124,
      longitude: 75.7873,
    };

    const chart = await provider.generateVedicChart({
      fullName: "Meera Deshmukh",
      ...birthInput,
      chartStyle: "NORTH_INDIAN",
    });

    const pdfBuffer = await renderAstrologyReportPdfBuffer({
      entitlementCode: "VV-RPT-26A9K4",
      reportTitle: "Brihat Janam Kundli & Career Report",
      devoteeName: "Meera Deshmukh",
      birthInput,
      chart,
    });

    expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
    expect(Buffer.byteLength(pdfBuffer)).toBeGreaterThan(1000);
    expect(pdfBuffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
