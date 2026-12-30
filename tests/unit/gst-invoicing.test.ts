import { describe, expect, it } from "vitest";
import {
  amountInWords,
  buildInvoiceLineSnapshots,
  formatInvoiceNumber,
  getIndianFinancialYear,
  validateIndianGstin,
} from "@/modules/invoicing/gst-calculator";
import { renderInvoicePdfBuffer } from "@/modules/invoicing/invoice-pdf";
import type { InvoiceDto } from "@/modules/invoicing/invoicing.types";
import { calculateOrderTaxAndTotals } from "@/modules/checkout/tax.service";

describe("GST & USD Invoicing Engine", () => {
  describe("getIndianFinancialYear", () => {
    it("resolves Indian Financial Year boundary dates accurately", () => {
      expect(getIndianFinancialYear(new Date("2026-03-31"))).toBe("25-26");
      expect(getIndianFinancialYear(new Date("2026-04-01"))).toBe("26-27");
      expect(getIndianFinancialYear(new Date("2027-01-15"))).toBe("26-27");
      expect(getIndianFinancialYear(new Date("2027-03-31"))).toBe("26-27");
      expect(getIndianFinancialYear(new Date("2027-04-01"))).toBe("27-28");
    });
  });

  describe("formatInvoiceNumber", () => {
    it("formats 4-digit zero-padded sequential invoice numbers and expands past 9999", () => {
      expect(formatInvoiceNumber("VV", "26-27", 1)).toBe("VV/26-27/0001");
      expect(formatInvoiceNumber("vv", "26-27", 42)).toBe("VV/26-27/0042");
      expect(formatInvoiceNumber("VV", "26-27", 9999)).toBe("VV/26-27/9999");
      expect(formatInvoiceNumber("VV", "26-27", 10000)).toBe("VV/26-27/10000");
    });
  });

  describe("validateIndianGstin", () => {
    it("accepts valid 15-character Indian GSTINs and extracts state code", () => {
      expect(validateIndianGstin("06AAECE1234F1Z5")).toEqual({
        valid: true,
        stateCode: "06",
      });
      expect(validateIndianGstin("  27aabcu9603r1zm ")).toEqual({
        valid: true,
        stateCode: "27",
      });
    });

    it("rejects malformed GSTINs", () => {
      expect(validateIndianGstin("06AAECE1234F1A5")).toEqual({
        valid: false,
        stateCode: null,
      });
      expect(validateIndianGstin("SHORT123")).toEqual({
        valid: false,
        stateCode: null,
      });
      expect(validateIndianGstin("")).toEqual({
        valid: false,
        stateCode: null,
      });
    });
  });

  describe("buildInvoiceLineSnapshots", () => {
    const sampleItems = [
      {
        title: "Rudrabhishek Puja",
        variantName: "Standard Sankalp",
        sku: "PUJA-RUDRA-01",
        hsnSacCode: "999799",
        quantity: 1,
        unitPriceMinor: 210_000, // INR 2,100.00
        lineTotalMinor: 210_000,
        gstRateBps: 1800, // 18%
      },
      {
        title: "Brass Diya Samagri Kit",
        variantName: "Medium Set",
        sku: "SAMAGRI-DIYA-02",
        hsnSacCode: "830629",
        quantity: 2,
        unitPriceMinor: 49_950, // INR 499.50 x 2 = INR 999.00
        lineTotalMinor: 99_900,
        gstRateBps: 1200, // 12%
      },
    ];

    it("computes Intra-State 50/50 CGST+SGST split balancing to exact paisa with checkout tax engine", () => {
      const discountMinor = 15_000; // INR 150.00 discount
      const orderTotals = calculateOrderTaxAndTotals({
        lines: sampleItems.map((item, idx) => ({
          id: String(idx),
          lineTotalMinor: item.lineTotalMinor,
          gstRateBps: item.gstRateBps,
        })),
        discountMinor,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      const snapshots = buildInvoiceLineSnapshots({
        items: sampleItems,
        discountMinor,
        currency: "INR",
        taxMode: "INTRA_STATE_GST",
      });

      const sumTaxable = snapshots.reduce((s, l) => s + l.taxableValueMinor, 0);
      const sumCgst = snapshots.reduce((s, l) => s + l.cgstMinor, 0);
      const sumSgst = snapshots.reduce((s, l) => s + l.sgstMinor, 0);
      const sumIgst = snapshots.reduce((s, l) => s + l.igstMinor, 0);
      const sumLineTotal = snapshots.reduce((s, l) => s + l.lineTotalMinor, 0);

      expect(sumTaxable).toBe(orderTotals.subtotalMinor - orderTotals.discountMinor);
      expect(sumCgst).toBe(orderTotals.taxBreakdown.cgstMinor);
      expect(sumSgst).toBe(orderTotals.taxBreakdown.sgstMinor);
      expect(sumIgst).toBe(0);
      expect(sumCgst + sumSgst).toBe(orderTotals.taxMinor);
      expect(sumLineTotal).toBe(orderTotals.totalMinor);
    });

    it("balances multiple odd-paisa Intra-State GST lines to exact order CGST/SGST totals", () => {
      // Three lines each having 5% GST on 2020 paise = 101 paise tax (odd!) -> total tax = 303 paise
      // Order taxBreakdown: cgst = 151, sgst = 152
      const oddItems = [1, 2, 3].map((n) => ({
        title: `Incense Pack ${n}`,
        variantName: "Box",
        sku: `INC-0${n}`,
        hsnSacCode: "330741",
        quantity: 1,
        unitPriceMinor: 2_020,
        lineTotalMinor: 2_020,
        gstRateBps: 500,
      }));

      const orderTotals = calculateOrderTaxAndTotals({
        lines: oddItems.map((i, idx) => ({
          id: String(idx),
          lineTotalMinor: i.lineTotalMinor,
          gstRateBps: i.gstRateBps,
        })),
        discountMinor: 0,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      const snapshots = buildInvoiceLineSnapshots({
        items: oddItems,
        discountMinor: 0,
        currency: "INR",
        taxMode: "INTRA_STATE_GST",
      });

      expect(snapshots.reduce((s, l) => s + l.cgstMinor, 0)).toBe(
        orderTotals.taxBreakdown.cgstMinor
      );
      expect(snapshots.reduce((s, l) => s + l.sgstMinor, 0)).toBe(
        orderTotals.taxBreakdown.sgstMinor
      );
    });

    it("computes Inter-State IGST balancing to exact paisa", () => {
      const discountMinor = 10_000;
      const orderTotals = calculateOrderTaxAndTotals({
        lines: sampleItems.map((item, idx) => ({
          id: String(idx),
          lineTotalMinor: item.lineTotalMinor,
          gstRateBps: item.gstRateBps,
        })),
        discountMinor,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "MH",
      });

      const snapshots = buildInvoiceLineSnapshots({
        items: sampleItems,
        discountMinor,
        currency: "INR",
        taxMode: "INTER_STATE_GST",
      });

      expect(snapshots.reduce((s, l) => s + l.cgstMinor, 0)).toBe(0);
      expect(snapshots.reduce((s, l) => s + l.sgstMinor, 0)).toBe(0);
      expect(snapshots.reduce((s, l) => s + l.igstMinor, 0)).toBe(
        orderTotals.taxBreakdown.igstMinor
      );
      expect(snapshots.reduce((s, l) => s + l.lineTotalMinor, 0)).toBe(
        orderTotals.totalMinor
      );
    });

    it("computes Zero-Rated USD Export line snapshots with 0 tax", () => {
      const usdItems = [
        {
          title: "Kashi Vishwanath Online Rudrabhishek",
          variantName: "Family Sankalp",
          sku: "PUJA-KASHI-USD",
          hsnSacCode: "999799",
          quantity: 1,
          unitPriceMinor: 5_000, // $50.00
          lineTotalMinor: 5_000,
          gstRateBps: 1800,
        },
      ];

      const snapshots = buildInvoiceLineSnapshots({
        items: usdItems,
        discountMinor: 500, // $5.00
        currency: "USD",
        taxMode: "ZERO_RATED_EXPORT",
      });

      expect(snapshots).toHaveLength(1);
      expect(snapshots[0]?.taxableValueMinor).toBe(4_500);
      expect(snapshots[0]?.gstRateBps).toBe(0);
      expect(snapshots[0]?.cgstMinor).toBe(0);
      expect(snapshots[0]?.sgstMinor).toBe(0);
      expect(snapshots[0]?.igstMinor).toBe(0);
      expect(snapshots[0]?.lineTotalMinor).toBe(4_500);
    });
  });

  describe("amountInWords", () => {
    it("formats INR amounts using Indian numbering system", () => {
      expect(amountInWords(210_000, "INR")).toBe(
        "Rupees Two Thousand One Hundred Only"
      );
      expect(amountInWords(12_500_050, "INR")).toBe(
        "Rupees One Lakh Twenty-Five Thousand and Fifty Paise Only"
      );
      expect(amountInWords(0, "INR")).toBe("Rupees Zero Only");
    });

    it("formats USD amounts using international numbering system", () => {
      expect(amountInWords(4_500, "USD")).toBe("US Dollars Forty-Five Only");
      expect(amountInWords(125_075, "USD")).toBe(
        "US Dollars One Thousand Two Hundred Fifty and Seventy-Five Cents Only"
      );
      expect(amountInWords(101, "USD")).toBe("US Dollars One and One Cent Only");
    });
  });

  describe("renderInvoicePdfBuffer", () => {
    it("renders a valid PDF buffer for an INR B2B GST Tax Invoice", async () => {
      const b2bInrInvoice: InvoiceDto = {
        id: "inv-inr-1",
        invoiceNumber: "VV/26-27/0001",
        financialYear: "26-27",
        orderId: "ord-inr-1",
        orderNumber: "VV-20260415-ABC123",
        invoiceType: "TAX_INVOICE_INR",
        taxMode: "INTRA_STATE_GST",
        sellerGstin: "06AAECE1234F1Z5",
        sellerLegalName: "Evexta Innovations Pvt. Ltd. (Vidhividhan)",
        sellerAddress: "Gurugram, Haryana 122002, India",
        sellerStateCode: "HR",
        buyerName: "Aarav Sharma",
        buyerEmail: "aarav@acme.in",
        buyerGstin: "06AABCU9603R1ZM",
        buyerLegalName: "Acme Spiritual Services Pvt. Ltd.",
        buyerRegisteredAddressSnapshot: {
          line1: "Plot 42, DLF Cyber City",
          line2: "Phase II",
          city: "Gurugram",
          postalCode: "122002",
        },
        buyerStateCode: "HR",
        currency: "INR",
        subtotalMinor: 210_000,
        discountMinor: 10_000,
        shippingMinor: 0,
        cgstMinor: 18_000,
        sgstMinor: 18_000,
        igstMinor: 0,
        totalMinor: 236_000,
        lineItemsSnapshot: [
          {
            title: "Maha Rudrabhishek Puja",
            variantName: "Family Sankalp",
            sku: "PUJA-RUDRA-FAM",
            hsnSacCode: "999799",
            quantity: 1,
            unitPriceMinor: 210_000,
            taxableValueMinor: 200_000,
            gstRateBps: 1800,
            cgstMinor: 18_000,
            sgstMinor: 18_000,
            igstMinor: 0,
            lineTotalMinor: 236_000,
          },
        ],
        pdfR2Key: null,
        issuedAt: "2026-04-15T10:30:00.000Z",
        emailedAt: null,
      };

      const buffer = await renderInvoicePdfBuffer(b2bInrInvoice);
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(Buffer.byteLength(buffer)).toBeGreaterThan(1000);
      expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    });

    it("renders a valid PDF buffer for a USD Zero-Rated Export Receipt", async () => {
      const usdExportInvoice: InvoiceDto = {
        id: "inv-usd-1",
        invoiceNumber: "VV/26-27/0002",
        financialYear: "26-27",
        orderId: "ord-usd-1",
        orderNumber: "VV-20260416-XYZ789",
        invoiceType: "EXPORT_RECEIPT_USD",
        taxMode: "ZERO_RATED_EXPORT",
        sellerGstin: "06AAECE1234F1Z5",
        sellerLegalName: "Evexta Innovations Pvt. Ltd. (Vidhividhan)",
        sellerAddress: "Gurugram, Haryana 122002, India",
        sellerStateCode: "HR",
        buyerName: "Priya Patel",
        buyerEmail: "priya@example.com",
        buyerGstin: null,
        buyerLegalName: null,
        buyerRegisteredAddressSnapshot: null,
        buyerStateCode: null,
        currency: "USD",
        subtotalMinor: 4_500,
        discountMinor: 0,
        shippingMinor: 0,
        cgstMinor: 0,
        sgstMinor: 0,
        igstMinor: 0,
        totalMinor: 4_500,
        lineItemsSnapshot: [
          {
            title: "Vedic Horoscope Consultation",
            variantName: "45 Min Live Video Session",
            sku: "ASTRO-LIVE-45",
            hsnSacCode: "999799",
            quantity: 1,
            unitPriceMinor: 4_500,
            taxableValueMinor: 4_500,
            gstRateBps: 0,
            cgstMinor: 0,
            sgstMinor: 0,
            igstMinor: 0,
            lineTotalMinor: 4_500,
          },
        ],
        pdfR2Key: null,
        issuedAt: "2026-04-16T15:00:00.000Z",
        emailedAt: null,
      };

      const buffer = await renderInvoicePdfBuffer(usdExportInvoice);
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(Buffer.byteLength(buffer)).toBeGreaterThan(1000);
      expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    });
  });
});
