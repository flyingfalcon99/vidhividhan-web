import crypto from "node:crypto";
import * as React from "react";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { order, orderItem, type OrderStatus } from "@/db/schema/commerce";
import {
  invoice,
  invoiceCounter,
  type InvoiceTaxMode,
  type InvoiceType,
} from "@/db/schema/invoicing";
import { InvoiceReceiptEmail } from "@/emails/invoice-receipt-email";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { getStorageProvider } from "@/lib/adapters/storage.adapter";
import { getEnv, isR2Configured } from "@/lib/env";
import { hasRequiredRole } from "@/modules/auth/rbac";
import {
  buildInvoiceLineSnapshots,
  formatInvoiceNumber,
  getIndianFinancialYear,
} from "./gst-calculator";
import { renderInvoicePdfBuffer } from "./invoice-pdf";
import type { InvoiceDto } from "./invoicing.types";

const INVOICEABLE_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "PAID",
  "PROCESSING",
  "FULFILLED",
]);

const INVOICE_ADMIN_ROLES = ["admin", "manager"] as const;

export class InvoicingError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "INVOICING_ERROR") {
    super(message);
    this.name = "InvoicingError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface InvoiceRequester {
  userId: string;
  role?: string | null;
}

export interface InvoiceDownloadResult {
  mode: "presigned" | "direct";
  downloadUrl: string;
  invoiceNumber: string;
  expiresInSeconds: number;
  filename: string;
  pdfBuffer?: Buffer;
}

function buildSafeInvoiceFilename(invoiceNumber: string): string {
  const safeBase = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "-");
  return `${safeBase}.pdf`;
}

function buildInvoiceR2Key(financialYear: string, invoiceNumber: string): string {
  const safeInvoiceNum = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "-");
  return `private/invoices/${financialYear}/${safeInvoiceNum}.pdf`;
}

function mapInvoiceToDto(
  invoiceRow: typeof invoice.$inferSelect,
  orderRow: typeof order.$inferSelect
): InvoiceDto {
  const env = getEnv();
  return {
    id: invoiceRow.id,
    invoiceNumber: invoiceRow.invoiceNumber,
    financialYear: invoiceRow.financialYear,
    orderId: invoiceRow.orderId,
    orderNumber: orderRow.orderNumber,
    invoiceType: invoiceRow.invoiceType,
    taxMode: invoiceRow.taxMode,
    sellerGstin: invoiceRow.sellerGstin,
    sellerLegalName: env.SELLER_LEGAL_NAME,
    sellerAddress: env.SELLER_ADDRESS,
    sellerStateCode: invoiceRow.sellerStateCode,
    buyerName: orderRow.customerName,
    buyerEmail: orderRow.customerEmail,
    buyerGstin: invoiceRow.buyerGstin ?? null,
    buyerLegalName: invoiceRow.buyerLegalName ?? null,
    buyerRegisteredAddressSnapshot: invoiceRow.buyerRegisteredAddressSnapshot ?? null,
    buyerStateCode: invoiceRow.buyerStateCode ?? null,
    currency: invoiceRow.currency,
    subtotalMinor: invoiceRow.subtotalMinor,
    discountMinor: invoiceRow.discountMinor,
    shippingMinor: invoiceRow.shippingMinor,
    cgstMinor: invoiceRow.cgstMinor,
    sgstMinor: invoiceRow.sgstMinor,
    igstMinor: invoiceRow.igstMinor,
    totalMinor: invoiceRow.totalMinor,
    lineItemsSnapshot: invoiceRow.lineItemsSnapshot ?? [],
    pdfR2Key: invoiceRow.pdfR2Key ?? null,
    issuedAt: invoiceRow.issuedAt.toISOString(),
    emailedAt: invoiceRow.emailedAt ? invoiceRow.emailedAt.toISOString() : null,
  };
}

function assertOrderAccess(orderRow: typeof order.$inferSelect, requester: InvoiceRequester): void {
  const isOwner = Boolean(orderRow.userId && orderRow.userId === requester.userId);
  const isPrivileged = hasRequiredRole(requester.role, INVOICE_ADMIN_ROLES);
  if (!isOwner && !isPrivileged) {
    throw new InvoicingError(
      "You do not have permission to access this invoice.",
      403,
      "FORBIDDEN"
    );
  }
}

async function archivePdfToR2IfConfigured(
  invoiceDto: InvoiceDto,
  pdfBuffer: Buffer
): Promise<string | null> {
  if (!isR2Configured()) {
    return null;
  }

  const key = buildInvoiceR2Key(invoiceDto.financialYear, invoiceDto.invoiceNumber);
  await getStorageProvider().uploadBuffer({
    key,
    body: pdfBuffer,
    contentType: "application/pdf",
    cacheControl: "private, max-age=31536000, immutable",
  });

  const db = getDb();
  await db.update(invoice).set({ pdfR2Key: key }).where(eq(invoice.id, invoiceDto.id));
  return key;
}

/**
 * Idempotently issues a sequential Indian GST Tax Invoice (INR) or Zero-Rated Export
 * Receipt (USD) for a paid order, archives the rendered PDF to private R2, and emails
 * the receipt PDF to the customer.
 */
export async function issueInvoiceForOrder(orderId: string): Promise<InvoiceDto> {
  const db = getDb();
  const env = getEnv();

  // Fast-path idempotency check before entering a transaction or touching counters.
  const [existingOrder] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!existingOrder) {
    throw new InvoicingError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  const [existingInvoice] = await db
    .select()
    .from(invoice)
    .where(eq(invoice.orderId, orderId))
    .limit(1);

  if (existingInvoice) {
    return mapInvoiceToDto(existingInvoice, existingOrder);
  }

  if (!INVOICEABLE_ORDER_STATUSES.has(existingOrder.status)) {
    throw new InvoicingError(
      `Cannot issue invoice for order in status "${existingOrder.status}". Order must be PAID, PROCESSING, or FULFILLED.`,
      400,
      "ORDER_NOT_PAID"
    );
  }

  const orderItems = await db.select().from(orderItem).where(eq(orderItem.orderId, orderId));

  const issuedAt = existingOrder.paidAt ?? new Date();
  const financialYear = getIndianFinancialYear(issuedAt);
  const currency = existingOrder.currency;
  const invoiceType: InvoiceType = currency === "USD" ? "EXPORT_RECEIPT_USD" : "TAX_INVOICE_INR";
  const taxMode: InvoiceTaxMode =
    currency === "USD"
      ? "ZERO_RATED_EXPORT"
      : (existingOrder.taxBreakdown?.mode ?? "INTER_STATE_GST");

  const sellerGstin = env.SELLER_GSTIN;
  const sellerStateCode = existingOrder.taxBreakdown?.sellerStateCode || env.SELLER_STATE_CODE;
  const buyerStateCode =
    existingOrder.billingStateCode ?? existingOrder.taxBreakdown?.buyerStateCode ?? null;

  const lineItemsSnapshot = buildInvoiceLineSnapshots({
    items: orderItems.map((item) => ({
      title: item.title,
      variantName: item.variantName,
      sku: item.sku,
      hsnSacCode: item.hsnSacCode,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      lineTotalMinor: item.lineTotalMinor,
      gstRateBps: item.gstRateBps,
    })),
    discountMinor: existingOrder.discountMinor,
    currency,
    taxMode,
  });

  const cgstMinor =
    taxMode === "INTRA_STATE_GST"
      ? lineItemsSnapshot.reduce((sum, line) => sum + line.cgstMinor, 0)
      : 0;
  const sgstMinor =
    taxMode === "INTRA_STATE_GST"
      ? lineItemsSnapshot.reduce((sum, line) => sum + line.sgstMinor, 0)
      : 0;
  const igstMinor =
    taxMode === "INTER_STATE_GST"
      ? lineItemsSnapshot.reduce((sum, line) => sum + line.igstMinor, 0)
      : 0;

  // Serialize per-order issuance and atomically increment the FY counter inside a DB tx.
  const { savedInvoice, newlyCreated } = await db.transaction(async (tx) => {
    // Lock the order row so concurrent capture calls for the same orderId never burn a sequence number.
    await tx.execute(sql`SELECT id FROM commerce."order" WHERE id = ${orderId} FOR UPDATE`);

    const [alreadyIssued] = await tx
      .select()
      .from(invoice)
      .where(eq(invoice.orderId, orderId))
      .limit(1);

    if (alreadyIssued) {
      return { savedInvoice: alreadyIssued, newlyCreated: false };
    }

    const [counter] = await tx
      .insert(invoiceCounter)
      .values({
        financialYear,
        lastSequence: 1,
        prefix: "VV",
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: invoiceCounter.financialYear,
        set: {
          lastSequence: sql`${invoiceCounter.lastSequence} + 1`,
          updatedAt: sql`NOW()`,
        },
      })
      .returning();

    if (!counter) {
      throw new InvoicingError(
        "Failed to allocate sequential invoice number.",
        500,
        "COUNTER_ALLOCATION_FAILED"
      );
    }

    const invoiceNumber = formatInvoiceNumber(
      counter.prefix,
      counter.financialYear,
      counter.lastSequence
    );

    const [inserted] = await tx
      .insert(invoice)
      .values({
        id: crypto.randomUUID(),
        invoiceNumber,
        financialYear,
        orderId: existingOrder.id,
        userId: existingOrder.userId,
        billingProfileId: existingOrder.billingProfileId,
        invoiceType,
        taxMode,
        sellerGstin,
        sellerStateCode,
        buyerGstin: existingOrder.buyerGstin ?? null,
        buyerLegalName: existingOrder.buyerLegalName ?? null,
        buyerRegisteredAddressSnapshot: existingOrder.buyerRegisteredAddress ?? null,
        buyerStateCode,
        currency,
        subtotalMinor: existingOrder.subtotalMinor,
        discountMinor: existingOrder.discountMinor,
        shippingMinor: existingOrder.shippingMinor,
        cgstMinor,
        sgstMinor,
        igstMinor,
        totalMinor: existingOrder.totalMinor,
        lineItemsSnapshot,
        pdfR2Key: null,
        issuedAt,
        emailedAt: null,
      })
      .returning();

    if (!inserted) {
      throw new InvoicingError(
        "Failed to persist statutory invoice record.",
        500,
        "INVOICE_PERSIST_FAILED"
      );
    }

    return { savedInvoice: inserted, newlyCreated: true };
  });

  const dto = mapInvoiceToDto(savedInvoice, existingOrder);

  if (!newlyCreated) {
    return dto;
  }

  // Render PDF buffer once for both R2 archival and email attachment.
  let pdfBuffer: Buffer | null = null;
  try {
    pdfBuffer = await renderInvoicePdfBuffer(dto);
  } catch (err) {
    console.error(`[invoicing] Failed to render PDF for invoice ${dto.invoiceNumber}:`, err);
  }

  if (pdfBuffer && isR2Configured()) {
    try {
      const r2Key = await archivePdfToR2IfConfigured(dto, pdfBuffer);
      if (r2Key) {
        dto.pdfR2Key = r2Key;
      }
    } catch (err) {
      console.error(
        `[invoicing] Failed to upload PDF to R2 for invoice ${dto.invoiceNumber}:`,
        err
      );
    }
  }

  // Non-fatal email dispatch with idempotency key and PDF attachment.
  if (dto.buyerEmail) {
    try {
      const filename = buildSafeInvoiceFilename(dto.invoiceNumber);
      const docTitle =
        dto.invoiceType === "EXPORT_RECEIPT_USD" ? "Export Receipt" : "GST Tax Invoice";

      await sendEmail({
        to: dto.buyerEmail,
        subject: `Vidhividhan ${docTitle} ${dto.invoiceNumber} (Order ${dto.orderNumber})`,
        react: React.createElement(InvoiceReceiptEmail, { invoice: dto }),
        idempotencyKey: `invoice-${dto.invoiceNumber}`,
        ...(pdfBuffer
          ? {
              attachments: [
                {
                  filename,
                  content: pdfBuffer,
                  contentType: "application/pdf",
                },
              ],
            }
          : {}),
      });

      const emailedAt = new Date();
      await db.update(invoice).set({ emailedAt }).where(eq(invoice.id, dto.id));
      dto.emailedAt = emailedAt.toISOString();
    } catch (err) {
      console.error(`[invoicing] Non-fatal email failure for invoice ${dto.invoiceNumber}:`, err);
    }
  }

  return dto;
}

/**
 * Verifies ownership/RBAC and triggers idempotent invoice issuance for a paid order.
 */
export async function issueInvoiceForOrderAsRequester(
  orderId: string,
  requester: InvoiceRequester
): Promise<InvoiceDto> {
  const db = getDb();
  const [orderRow] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!orderRow) {
    throw new InvoicingError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  assertOrderAccess(orderRow, requester);
  return issueInvoiceForOrder(orderId);
}

/**
 * Retrieves an existing invoice for an order after verifying owner or admin/manager RBAC.
 */
export async function getInvoiceByOrderId(
  orderId: string,
  requester: InvoiceRequester
): Promise<InvoiceDto> {
  const db = getDb();

  const [orderRow] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!orderRow) {
    throw new InvoicingError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  assertOrderAccess(orderRow, requester);

  const [invoiceRow] = await db.select().from(invoice).where(eq(invoice.orderId, orderId)).limit(1);

  if (!invoiceRow) {
    throw new InvoicingError(
      "Invoice has not been issued for this order yet.",
      404,
      "INVOICE_NOT_FOUND"
    );
  }

  return mapInvoiceToDto(invoiceRow, orderRow);
}

/**
 * Verifies ownership/RBAC, ensures the invoice exists (auto-issuing if paid and missing),
 * and returns the rendered PDF buffer for direct streaming downloads.
 */
export async function getInvoicePdfBuffer(
  orderId: string,
  requester: InvoiceRequester
): Promise<{ pdfBuffer: Buffer; invoiceNumber: string; filename: string }> {
  const db = getDb();

  const [orderRow] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!orderRow) {
    throw new InvoicingError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  assertOrderAccess(orderRow, requester);

  const [existingInvoice] = await db
    .select()
    .from(invoice)
    .where(eq(invoice.orderId, orderId))
    .limit(1);

  const dto = existingInvoice
    ? mapInvoiceToDto(existingInvoice, orderRow)
    : await issueInvoiceForOrder(orderId);

  const pdfBuffer = await renderInvoicePdfBuffer(dto);

  if (!dto.pdfR2Key && isR2Configured()) {
    try {
      await archivePdfToR2IfConfigured(dto, pdfBuffer);
    } catch (err) {
      console.error(`[invoicing] Failed to backfill R2 PDF for invoice ${dto.invoiceNumber}:`, err);
    }
  }

  return {
    pdfBuffer,
    invoiceNumber: dto.invoiceNumber,
    filename: buildSafeInvoiceFilename(dto.invoiceNumber),
  };
}

/**
 * Verifies ownership/RBAC, ensures the invoice & archived PDF exist (regenerating on the fly
 * if `pdfR2Key` is missing), and returns a 300-second presigned R2 `GetObjectCommand` URL
 * (or a direct PDF buffer + fallback download URL when R2 is unconfigured).
 */
export async function getInvoiceDownloadUrl(
  orderId: string,
  requester: InvoiceRequester
): Promise<InvoiceDownloadResult> {
  const db = getDb();

  const [orderRow] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!orderRow) {
    throw new InvoicingError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  assertOrderAccess(orderRow, requester);

  const [existingInvoice] = await db
    .select()
    .from(invoice)
    .where(eq(invoice.orderId, orderId))
    .limit(1);

  const dto = existingInvoice
    ? mapInvoiceToDto(existingInvoice, orderRow)
    : await issueInvoiceForOrder(orderId);

  const filename = buildSafeInvoiceFilename(dto.invoiceNumber);

  if (isR2Configured()) {
    let r2Key = dto.pdfR2Key;
    if (!r2Key) {
      const pdfBuffer = await renderInvoicePdfBuffer(dto);
      r2Key = await archivePdfToR2IfConfigured(dto, pdfBuffer);
    }

    if (r2Key) {
      const { downloadUrl, expiresInSeconds } =
        await getStorageProvider().createPresignedDownloadUrl({
          key: r2Key,
          expiresInSeconds: 300,
          downloadFilename: filename,
        });

      return {
        mode: "presigned",
        downloadUrl,
        invoiceNumber: dto.invoiceNumber,
        expiresInSeconds,
        filename,
      };
    }
  }

  // Fallback when R2 is unconfigured (local development / automated tests).
  const pdfBuffer = await renderInvoicePdfBuffer(dto);
  return {
    mode: "direct",
    downloadUrl: `/api/invoices/${encodeURIComponent(orderId)}/download?direct=1`,
    invoiceNumber: dto.invoiceNumber,
    expiresInSeconds: 300,
    filename,
    pdfBuffer,
  };
}
