import { and, asc, eq, gte, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { order } from "@/db/schema/commerce";
import {
  invoice,
  type InvoiceLineItemSnapshot,
  type InvoiceTaxMode,
  type InvoiceType,
} from "@/db/schema/invoicing";
import type { SupportedCurrency } from "@/lib/utils";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30

export const GSTR1_CSV_HEADERS = [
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
] as const;

export class GstExportError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "GST_EXPORT_ERROR") {
    super(message);
    this.name = "GstExportError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface GstExportActor {
  userId: string;
  role: string;
  ipAddress?: string | null;
}

export interface GstExportRow {
  invoiceNumber: string;
  /** Statutory invoice issue date formatted as YYYY-MM-DD (IST) */
  invoiceDate: string;
  orderNumber: string;
  invoiceType: InvoiceType;
  taxMode: InvoiceTaxMode;
  currency: SupportedCurrency;
  buyerName: string;
  buyerLegalName: string | null;
  buyerGstin: string | null;
  buyerState: string | null;
  /** Deduplicated HSN/SAC codes from line items, e.g. "830629; 999799" */
  hsnSac: string;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxableValueMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
}

export interface GstExportTotals {
  invoiceCount: number;
  inrInvoiceCount: number;
  usdInvoiceCount: number;
  b2bInvoiceCount: number;
  subtotalInrMinor: number;
  discountInrMinor: number;
  shippingInrMinor: number;
  taxableValueInrMinor: number;
  cgstInrMinor: number;
  sgstInrMinor: number;
  igstInrMinor: number;
  totalTaxInrMinor: number;
  totalInrMinor: number;
  subtotalUsdMinor: number;
  discountUsdMinor: number;
  shippingUsdMinor: number;
  taxableValueUsdMinor: number;
  totalUsdMinor: number;
}

export interface MonthlyGstCsvResult {
  filename: string;
  csv: string;
  rowCount: number;
  totals: GstExportTotals;
  rows: GstExportRow[];
}

/**
 * Formats integer minor currency units (INR paise or USD cents) into an exact
 * 2-decimal major-unit string using integer arithmetic so totals balance to
 * the exact paisa/cent with zero floating-point drift.
 */
export function formatMinorToMajor(minorUnits: number): string {
  const safeMinor = Math.round(minorUnits);
  const sign = safeMinor < 0 ? "-" : "";
  const abs = Math.abs(safeMinor);
  const major = Math.floor(abs / 100);
  const fractional = abs % 100;
  return `${sign}${major}.${String(fractional).padStart(2, "0")}`;
}

/**
 * RFC 4180 compliant CSV cell encoder.
 * Wraps fields containing commas, double quotes, CR, or LF in double quotes
 * and doubles any internal double quotes.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Pure helper that serializes `GstExportRow[]` into an RFC 4180 escaped,
 * CA-ready GSTR-1 CSV string with exact 2-decimal major-unit monetary columns.
 */
export function buildGstr1Csv(rows: GstExportRow[]): string {
  const lines: string[] = [GSTR1_CSV_HEADERS.map((h) => escapeCsvCell(h)).join(",")];

  for (const row of rows) {
    const cells = [
      row.invoiceNumber,
      row.invoiceDate,
      row.orderNumber,
      row.invoiceType,
      row.taxMode,
      row.currency,
      row.buyerName,
      row.buyerLegalName ?? "",
      row.buyerGstin ?? "",
      row.buyerState ?? "",
      row.hsnSac,
      formatMinorToMajor(row.subtotalMinor),
      formatMinorToMajor(row.discountMinor),
      formatMinorToMajor(row.shippingMinor),
      formatMinorToMajor(row.taxableValueMinor),
      formatMinorToMajor(row.cgstMinor),
      formatMinorToMajor(row.sgstMinor),
      formatMinorToMajor(row.igstMinor),
      formatMinorToMajor(row.totalMinor),
    ];

    lines.push(cells.map((cell) => escapeCsvCell(cell)).join(","));
  }

  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Aggregates exact integer minor-unit totals across INR and USD export rows.
 */
export function summarizeGstExportRows(rows: GstExportRow[]): GstExportTotals {
  const totals: GstExportTotals = {
    invoiceCount: rows.length,
    inrInvoiceCount: 0,
    usdInvoiceCount: 0,
    b2bInvoiceCount: 0,
    subtotalInrMinor: 0,
    discountInrMinor: 0,
    shippingInrMinor: 0,
    taxableValueInrMinor: 0,
    cgstInrMinor: 0,
    sgstInrMinor: 0,
    igstInrMinor: 0,
    totalTaxInrMinor: 0,
    totalInrMinor: 0,
    subtotalUsdMinor: 0,
    discountUsdMinor: 0,
    shippingUsdMinor: 0,
    taxableValueUsdMinor: 0,
    totalUsdMinor: 0,
  };

  for (const row of rows) {
    if (row.buyerGstin && row.buyerGstin.trim().length > 0) {
      totals.b2bInvoiceCount += 1;
    }

    if (row.currency === "USD") {
      totals.usdInvoiceCount += 1;
      totals.subtotalUsdMinor += row.subtotalMinor;
      totals.discountUsdMinor += row.discountMinor;
      totals.shippingUsdMinor += row.shippingMinor;
      totals.taxableValueUsdMinor += row.taxableValueMinor;
      totals.totalUsdMinor += row.totalMinor;
    } else {
      totals.inrInvoiceCount += 1;
      totals.subtotalInrMinor += row.subtotalMinor;
      totals.discountInrMinor += row.discountMinor;
      totals.shippingInrMinor += row.shippingMinor;
      totals.taxableValueInrMinor += row.taxableValueMinor;
      totals.cgstInrMinor += row.cgstMinor;
      totals.sgstInrMinor += row.sgstMinor;
      totals.igstInrMinor += row.igstMinor;
      totals.totalTaxInrMinor += row.cgstMinor + row.sgstMinor + row.igstMinor;
      totals.totalInrMinor += row.totalMinor;
    }
  }

  return totals;
}

function formatIstDate(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function extractHsnSacSummary(lineItems: InvoiceLineItemSnapshot[] | null | undefined): string {
  if (!lineItems || lineItems.length === 0) return "";
  const unique = new Set<string>();
  for (const item of lineItems) {
    const code = item.hsnSacCode?.trim();
    if (code) {
      unique.add(code);
    }
  }
  return Array.from(unique).sort().join("; ");
}

function getIstMonthUtcRange(year: number, month: number): { startUtc: Date; endUtc: Date } {
  const startUtc = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0) - IST_OFFSET_MS);
  const endUtc = new Date(Date.UTC(year, month, 1, 0, 0, 0) - IST_OFFSET_MS);
  return { startUtc, endUtc };
}

/**
 * Generates a CA-ready monthly GSTR-1 CSV export for the given IST calendar month,
 * querying `commerce.invoice` joined with `commerce.order`, balancing exact paise/cents,
 * and writing an immutable `GST_EXPORT_GENERATED` admin audit log entry.
 */
export async function generateMonthlyGstCsv(
  actor: GstExportActor,
  params: { year: number; month: number; skipAudit?: boolean }
): Promise<MonthlyGstCsvResult> {
  const { year, month, skipAudit = false } = params;

  if (!Number.isInteger(year) || year < 2020 || year > 2100) {
    throw new GstExportError("Year must be a valid 4-digit integer between 2020 and 2100.", 400);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new GstExportError("Month must be an integer between 1 and 12.", 400);
  }

  const db = getDb();
  const { startUtc, endUtc } = getIstMonthUtcRange(year, month);

  const records = await db
    .select({
      invoice,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      orderBillingStateCode: order.billingStateCode,
    })
    .from(invoice)
    .innerJoin(order, eq(invoice.orderId, order.id))
    .where(and(gte(invoice.issuedAt, startUtc), lt(invoice.issuedAt, endUtc)))
    .orderBy(asc(invoice.issuedAt), asc(invoice.invoiceNumber));

  const rows: GstExportRow[] = records.map((record) => {
    const inv = record.invoice;
    const taxableValueMinor = Math.max(0, inv.subtotalMinor - inv.discountMinor);

    return {
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: formatIstDate(inv.issuedAt),
      orderNumber: record.orderNumber,
      invoiceType: inv.invoiceType,
      taxMode: inv.taxMode,
      currency: inv.currency,
      buyerName: record.customerName,
      buyerLegalName: inv.buyerLegalName ?? null,
      buyerGstin: inv.buyerGstin ?? null,
      buyerState: inv.buyerStateCode ?? record.orderBillingStateCode ?? null,
      hsnSac: extractHsnSacSummary(inv.lineItemsSnapshot),
      subtotalMinor: inv.subtotalMinor,
      discountMinor: inv.discountMinor,
      shippingMinor: inv.shippingMinor,
      taxableValueMinor,
      cgstMinor: inv.cgstMinor,
      sgstMinor: inv.sgstMinor,
      igstMinor: inv.igstMinor,
      totalMinor: inv.totalMinor,
    };
  });

  const totals = summarizeGstExportRows(rows);
  const csv = buildGstr1Csv(rows);
  const paddedMonth = String(month).padStart(2, "0");
  const periodKey = `${year}-${paddedMonth}`;
  const filename = `vidhividhan-gstr1-${periodKey}.csv`;

  if (!skipAudit) {
    await recordAdminAuditLog({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "GST_EXPORT_GENERATED",
      entityType: "gst_report",
      entityId: periodKey,
      diff: {
        year,
        month,
        filename,
        rowCount: rows.length,
        totals,
      },
      ipAddress: actor.ipAddress ?? null,
    });
  }

  return {
    filename,
    csv,
    rowCount: rows.length,
    totals,
    rows,
  };
}
