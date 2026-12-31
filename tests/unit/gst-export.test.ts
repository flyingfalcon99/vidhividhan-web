import { describe, expect, it } from "vitest";
import {
  GSTR1_CSV_HEADERS,
  buildGstr1Csv,
  escapeCsvCell,
  formatMinorToMajor,
  summarizeGstExportRows,
  type GstExportRow,
} from "@/modules/admin/gst-export.service";

/**
 * Minimal RFC 4180 CSV parser used strictly in tests to verify round-trip fidelity
 * including quoted commas, doubled quotes, and embedded line breaks.
 */
function parseRfc4180Csv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csv.length; i += 1) {
    const ch = csv[i];
    const next = csv[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

describe("Monthly GSTR-1 CSV Export Engine", () => {
  describe("escapeCsvCell & formatMinorToMajor", () => {
    it("escapes commas, double quotes, and newlines according to RFC 4180", () => {
      expect(escapeCsvCell("Plain Text")).toBe("Plain Text");
      expect(escapeCsvCell(null)).toBe("");
      expect(escapeCsvCell(undefined)).toBe("");
      expect(escapeCsvCell("Sharma, Aarav")).toBe('"Sharma, Aarav"');
      expect(escapeCsvCell('Sri "Kashi" Trust')).toBe('"Sri ""Kashi"" Trust"');
      expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
      expect(escapeCsvCell('Acme, "Vedic"\r\nEnterprises')).toBe('"Acme, ""Vedic""\r\nEnterprises"');
    });

    it("formats integer minor units to exact 2-decimal major units without floating-point drift", () => {
      expect(formatMinorToMajor(0)).toBe("0.00");
      expect(formatMinorToMajor(1)).toBe("0.01");
      expect(formatMinorToMajor(101)).toBe("1.01");
      expect(formatMinorToMajor(236_000)).toBe("2360.00");
      expect(formatMinorToMajor(199_999)).toBe("1999.99");
      expect(formatMinorToMajor(-505)).toBe("-5.05");
    });
  });

  describe("buildGstr1Csv", () => {
    const intraStateB2bRow: GstExportRow = {
      invoiceNumber: "VV/26-27/0001",
      invoiceDate: "2026-12-05",
      orderNumber: "VV-20261205-001",
      invoiceType: "TAX_INVOICE_INR",
      taxMode: "INTRA_STATE_GST",
      currency: "INR",
      buyerName: "Sharma, Aarav",
      buyerLegalName: 'Acme "Sacred" Services, Pvt. Ltd.',
      buyerGstin: "06AABCU9603R1ZM",
      buyerState: "HR",
      hsnSac: "830629; 999799",
      subtotalMinor: 309_900, // ₹3,099.00
      discountMinor: 15_000, // ₹150.00
      shippingMinor: 0,
      taxableValueMinor: 294_900, // ₹2,949.00
      // Odd-paisa split example: total GST = 47,201 paise -> CGST 23,600 + SGST 23,601
      cgstMinor: 23_600,
      sgstMinor: 23_601,
      igstMinor: 0,
      totalMinor: 342_101, // 294,900 + 23,600 + 23,601 = 342,101 paise exact
    };

    const interStateB2cRow: GstExportRow = {
      invoiceNumber: "VV/26-27/0002",
      invoiceDate: "2026-12-12",
      orderNumber: "VV-20261212-002",
      invoiceType: "TAX_INVOICE_INR",
      taxMode: "INTER_STATE_GST",
      currency: "INR",
      buyerName: "Meera Nair",
      buyerLegalName: null,
      buyerGstin: null,
      buyerState: "MH",
      hsnSac: "330741",
      subtotalMinor: 125_000, // ₹1,250.00
      discountMinor: 5_000, // ₹50.00
      shippingMinor: 9_900, // ₹99.00
      taxableValueMinor: 120_000, // ₹1,200.00
      cgstMinor: 0,
      sgstMinor: 0,
      igstMinor: 14_400, // 12% IGST = ₹144.00
      totalMinor: 144_300, // 120,000 + 9,900 + 14,400 = 144,300 paise exact
    };

    const usdExportRow: GstExportRow = {
      invoiceNumber: "VV/26-27/0003",
      invoiceDate: "2026-12-18",
      orderNumber: "VV-20261218-003",
      invoiceType: "EXPORT_RECEIPT_USD",
      taxMode: "ZERO_RATED_EXPORT",
      currency: "USD",
      buyerName: "Priya Patel\nSan Jose",
      buyerLegalName: null,
      buyerGstin: null,
      buyerState: null,
      hsnSac: "999799",
      subtotalMinor: 5_000, // $50.00
      discountMinor: 500, // $5.00
      shippingMinor: 1_500, // $15.00
      taxableValueMinor: 4_500, // $45.00
      cgstMinor: 0,
      sgstMinor: 0,
      igstMinor: 0,
      totalMinor: 6_000, // $60.00 exact
    };

    const rows = [intraStateB2bRow, interStateB2cRow, usdExportRow];

    it("outputs the exact CA-ready GSTR-1 column headers and parses cleanly via RFC 4180", () => {
      const csv = buildGstr1Csv(rows);
      expect(csv.endsWith("\r\n")).toBe(true);

      const parsed = parseRfc4180Csv(csv);
      expect(parsed).toHaveLength(4); // 1 header + 3 data rows
      expect(parsed[0]).toEqual([...GSTR1_CSV_HEADERS]);
      expect(parsed[0]).toEqual([
        "Invoice Number",
        "Invoice Date",
        "Order Number",
        "Invoice Type",
        "Tax Mode",
        "Currency",
        "Buyer Name",
        "Buyer Legal Name",
        "Buyer GSTIN",
        "Buyer State",
        "HSN/SAC",
        "Subtotal",
        "Discount",
        "Shipping",
        "Taxable Value",
        "CGST",
        "SGST",
        "IGST",
        "Total",
      ]);
    });

    it("preserves RFC 4180 escaped commas, quotes, newlines and B2B buyerLegalName + buyerGstin", () => {
      const csv = buildGstr1Csv(rows);

      // Raw RFC 4180 escaping assertions
      expect(csv).toContain('"Sharma, Aarav"');
      expect(csv).toContain('"Acme ""Sacred"" Services, Pvt. Ltd."');
      expect(csv).toContain('"Priya Patel\nSan Jose"');

      const parsed = parseRfc4180Csv(csv);
      const b2b = parsed[1]!;
      expect(b2b[6]).toBe("Sharma, Aarav");
      expect(b2b[7]).toBe('Acme "Sacred" Services, Pvt. Ltd.');
      expect(b2b[8]).toBe("06AABCU9603R1ZM");
      expect(b2b[9]).toBe("HR");
      expect(b2b[10]).toBe("830629; 999799");

      const b2c = parsed[2]!;
      expect(b2c[7]).toBe("");
      expect(b2c[8]).toBe("");
      expect(b2c[9]).toBe("MH");

      const usd = parsed[3]!;
      expect(usd[6]).toBe("Priya Patel\nSan Jose");
      expect(usd[7]).toBe("");
      expect(usd[8]).toBe("");
      expect(usd[9]).toBe("");
    });

    it("balances Intra-State CGST+SGST, Inter-State IGST, and Zero-Rated USD Export to the exact paisa/cent", () => {
      const csv = buildGstr1Csv(rows);
      const parsed = parseRfc4180Csv(csv);

      const toMinor = (decimalStr: string): number => {
        const [majorStr, fracStr = "00"] = decimalStr.split(".");
        return Number(majorStr) * 100 + Number(fracStr);
      };

      // Row 1: Intra-State CGST + SGST (with odd-paisa split)
      const intra = parsed[1]!;
      expect(intra[4]).toBe("INTRA_STATE_GST");
      expect(intra[11]).toBe("3099.00"); // Subtotal
      expect(intra[12]).toBe("150.00"); // Discount
      expect(intra[13]).toBe("0.00"); // Shipping
      expect(intra[14]).toBe("2949.00"); // Taxable Value
      expect(intra[15]).toBe("236.00"); // CGST
      expect(intra[16]).toBe("236.01"); // SGST
      expect(intra[17]).toBe("0.00"); // IGST
      expect(intra[18]).toBe("3421.01"); // Total
      expect(toMinor(intra[11]!) - toMinor(intra[12]!)).toBe(toMinor(intra[14]!));
      expect(
        toMinor(intra[14]!) +
          toMinor(intra[13]!) +
          toMinor(intra[15]!) +
          toMinor(intra[16]!) +
          toMinor(intra[17]!)
      ).toBe(toMinor(intra[18]!));

      // Row 2: Inter-State IGST
      const inter = parsed[2]!;
      expect(inter[4]).toBe("INTER_STATE_GST");
      expect(inter[11]).toBe("1250.00");
      expect(inter[12]).toBe("50.00");
      expect(inter[13]).toBe("99.00");
      expect(inter[14]).toBe("1200.00");
      expect(inter[15]).toBe("0.00");
      expect(inter[16]).toBe("0.00");
      expect(inter[17]).toBe("144.00");
      expect(inter[18]).toBe("1443.00");
      expect(toMinor(inter[11]!) - toMinor(inter[12]!)).toBe(toMinor(inter[14]!));
      expect(
        toMinor(inter[14]!) +
          toMinor(inter[13]!) +
          toMinor(inter[15]!) +
          toMinor(inter[16]!) +
          toMinor(inter[17]!)
      ).toBe(toMinor(inter[18]!));

      // Row 3: Zero-Rated USD Export
      const usd = parsed[3]!;
      expect(usd[3]).toBe("EXPORT_RECEIPT_USD");
      expect(usd[4]).toBe("ZERO_RATED_EXPORT");
      expect(usd[5]).toBe("USD");
      expect(usd[11]).toBe("50.00");
      expect(usd[12]).toBe("5.00");
      expect(usd[13]).toBe("15.00");
      expect(usd[14]).toBe("45.00");
      expect(usd[15]).toBe("0.00");
      expect(usd[16]).toBe("0.00");
      expect(usd[17]).toBe("0.00");
      expect(usd[18]).toBe("60.00");
      expect(toMinor(usd[11]!) - toMinor(usd[12]!)).toBe(toMinor(usd[14]!));
      expect(toMinor(usd[14]!) + toMinor(usd[13]!)).toBe(toMinor(usd[18]!));
    });

    it("computes exact aggregated INR & USD totals across mixed rows", () => {
      const totals = summarizeGstExportRows(rows);
      expect(totals.invoiceCount).toBe(3);
      expect(totals.inrInvoiceCount).toBe(2);
      expect(totals.usdInvoiceCount).toBe(1);
      expect(totals.b2bInvoiceCount).toBe(1);

      expect(totals.taxableValueInrMinor).toBe(414_900); // 294,900 + 120,000
      expect(totals.cgstInrMinor).toBe(23_600);
      expect(totals.sgstInrMinor).toBe(23_601);
      expect(totals.igstInrMinor).toBe(14_400);
      expect(totals.totalTaxInrMinor).toBe(61_601);
      expect(totals.shippingInrMinor).toBe(9_900);
      expect(totals.totalInrMinor).toBe(486_401);
      expect(
        totals.taxableValueInrMinor + totals.shippingInrMinor + totals.totalTaxInrMinor
      ).toBe(totals.totalInrMinor);

      expect(totals.taxableValueUsdMinor).toBe(4_500);
      expect(totals.shippingUsdMinor).toBe(1_500);
      expect(totals.totalUsdMinor).toBe(6_000);
    });

    it("emits a valid header-only CSV when there are zero invoices for a month", () => {
      const csv = buildGstr1Csv([]);
      const parsed = parseRfc4180Csv(csv);
      expect(parsed).toHaveLength(1);
      expect(parsed[0]).toEqual([...GSTR1_CSV_HEADERS]);
    });
  });
});
