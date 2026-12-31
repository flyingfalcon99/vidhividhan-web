import crypto from "node:crypto";
import * as React from "react";
import { and, desc, eq, gte, ilike, inArray, lt, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ORDER_STATUSES,
  order,
  orderItem,
  type AddressSnapshot,
  type OrderStatus,
  type PaymentProviderName,
  type TaxBreakdown,
} from "@/db/schema/commerce";
import { invoice, type InvoiceType } from "@/db/schema/invoicing";
import {
  orderFulfillment,
  type FulfillmentKind,
  type FulfillmentStatus,
} from "@/db/schema/operations";
import { muhuratSlot, ritualBooking } from "@/db/schema/booking";
import { supportTicket } from "@/db/schema/account";
import type { CatalogArchetype } from "@/db/schema/catalog";
import type { SupportedCurrency } from "@/lib/utils";
import { getEnv } from "@/lib/env";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { OrderShippedEmail } from "@/emails/order-shipped-email";
import { adminFulfillmentSchema, type AdminDashboardKpis } from "@/modules/admin/admin.types";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30
const VALID_ORDER_STATUS_SET = new Set<string>(ORDER_STATUSES);

export class AdminOrderError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "ADMIN_ORDER_ERROR") {
    super(message);
    this.name = "AdminOrderError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface AdminOrderActor {
  userId: string;
  role: string;
  email?: string;
  name?: string;
  ipAddress?: string | null;
}

export interface AdminOrderItemDto {
  id: string;
  itemId: string;
  variantId: string;
  archetype: CatalogArchetype;
  title: string;
  variantName: string;
  sku: string;
  hsnSacCode: string | null;
  gstRateBps: number;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
  taxMinor: number;
}

export interface AdminOrderFulfillmentDto {
  id: string;
  orderId: string;
  fulfillmentKind: FulfillmentKind;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: FulfillmentStatus;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrderDto {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  currency: SupportedCurrency;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  taxBreakdown: TaxBreakdown;
  couponCode: string | null;
  shippingAddress: AddressSnapshot | null;
  prasadamAddress: AddressSnapshot | null;
  buyerGstin: string | null;
  buyerLegalName: string | null;
  billingStateCode: string | null;
  requiresShipping: boolean;
  status: OrderStatus;
  paymentProvider: PaymentProviderName;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  invoiceType: InvoiceType | null;
  items: AdminOrderItemDto[];
  fulfillments: AdminOrderFulfillmentDto[];
  latestFulfillments: {
    SAMAGRI_SHIPMENT: AdminOrderFulfillmentDto | null;
    PRASADAM_DISPATCH: AdminOrderFulfillmentDto | null;
  };
}

export interface ListAdminOrdersParams {
  status?: OrderStatus | "ALL" | string;
  search?: string;
  limit?: number;
}

export interface UpsertFulfillmentResult {
  fulfillment: AdminOrderFulfillmentDto;
  orderStatus: OrderStatus;
  emailSent: boolean;
}

function getIstDayBounds(now = new Date()): {
  todayIstDate: string;
  startOfDayUtc: Date;
  endOfDayUtc: Date;
  startOfMonthUtc: Date;
} {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const day = istNow.getUTCDate();

  const todayIstDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const startOfDayUtc = new Date(Date.UTC(year, month, day, 0, 0, 0) - IST_OFFSET_MS);
  const endOfDayUtc = new Date(Date.UTC(year, month, day + 1, 0, 0, 0) - IST_OFFSET_MS);
  const startOfMonthUtc = new Date(Date.UTC(year, month, 1, 0, 0, 0) - IST_OFFSET_MS);

  return { todayIstDate, startOfDayUtc, endOfDayUtc, startOfMonthUtc };
}

function mapFulfillmentRow(row: typeof orderFulfillment.$inferSelect): AdminOrderFulfillmentDto {
  return {
    id: row.id,
    orderId: row.orderId,
    fulfillmentKind: row.fulfillmentKind,
    carrier: row.carrier ?? null,
    trackingNumber: row.trackingNumber ?? null,
    trackingUrl: row.trackingUrl ?? null,
    status: row.status,
    dispatchedAt: row.dispatchedAt ? row.dispatchedAt.toISOString() : null,
    deliveredAt: row.deliveredAt ? row.deliveredAt.toISOString() : null,
    notes: row.notes ?? null,
    updatedBy: row.updatedBy ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Fetches live operational KPIs from Neon PostgreSQL for the Admin Control Center:
 * - Today's scheduled rituals (IST)
 * - Pending physical Samagri / Prasadam fulfillments
 * - Open support & Tirth Yatra tickets
 * - Month-to-Date INR & USD revenue (IST calendar month)
 * - Total order count
 */
export async function getAdminDashboardKpis(): Promise<AdminDashboardKpis> {
  const db = getDb();
  const { todayIstDate, startOfDayUtc, endOfDayUtc, startOfMonthUtc } = getIstDayBounds();

  const [
    todaysRitualsRows,
    activeFulfillmentRows,
    untrackedPhysicalOrdersRows,
    openSupportRows,
    mtdRevenueRows,
    totalOrdersRows,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(ritualBooking)
      .leftJoin(muhuratSlot, eq(ritualBooking.muhuratSlotId, muhuratSlot.id))
      .where(
        and(
          ne(ritualBooking.status, "CANCELLED"),
          or(
            eq(muhuratSlot.slotDate, todayIstDate),
            and(
              gte(ritualBooking.scheduledAt, startOfDayUtc),
              lt(ritualBooking.scheduledAt, endOfDayUtc)
            )
          )
        )
      ),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(orderFulfillment)
      .where(inArray(orderFulfillment.status, ["PACKING", "DISPATCHED", "IN_TRANSIT"])),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(order)
      .where(
        and(
          inArray(order.status, ["PAID", "PROCESSING"]),
          or(eq(order.requiresShipping, true), sql`${order.prasadamAddress} IS NOT NULL`),
          sql`NOT EXISTS (
            SELECT 1 FROM commerce.order_fulfillment f
            WHERE f.order_id = ${order.id}
          )`
        )
      ),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(supportTicket)
      .where(inArray(supportTicket.status, ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER"])),

    db
      .select({
        currency: order.currency,
        revenueMinor: sql<number>`coalesce(sum(${order.totalMinor}), 0)::bigint`,
      })
      .from(order)
      .where(
        and(
          inArray(order.status, ["PAID", "PROCESSING", "FULFILLED"]),
          sql`coalesce(${order.paidAt}, ${order.createdAt}) >= ${startOfMonthUtc}`
        )
      )
      .groupBy(order.currency),

    db.select({ count: sql<number>`count(*)::int` }).from(order),
  ]);

  let mtdRevenueInrMinor = 0;
  let mtdRevenueUsdMinor = 0;

  for (const row of mtdRevenueRows) {
    const amount = Number(row.revenueMinor ?? 0);
    if (row.currency === "INR") {
      mtdRevenueInrMinor = amount;
    } else if (row.currency === "USD") {
      mtdRevenueUsdMinor = amount;
    }
  }

  return {
    todaysRitualsCount: Number(todaysRitualsRows[0]?.count ?? 0),
    pendingFulfillmentsCount:
      Number(activeFulfillmentRows[0]?.count ?? 0) +
      Number(untrackedPhysicalOrdersRows[0]?.count ?? 0),
    openSupportTicketsCount: Number(openSupportRows[0]?.count ?? 0),
    mtdRevenueInrMinor,
    mtdRevenueUsdMinor,
    totalOrdersCount: Number(totalOrdersRows[0]?.count ?? 0),
  };
}

/**
 * Lists orders for the Admin Orders & Fulfillment console joined with:
 * - Frozen `order_item` rows
 * - `order_fulfillment` rows (both `SAMAGRI_SHIPMENT` and `PRASADAM_DISPATCH`)
 * - Issued GST / Export `invoice` metadata
 */
export async function listAdminOrders(
  params: ListAdminOrdersParams = {}
): Promise<AdminOrderDto[]> {
  const db = getDb();
  const limit = Math.min(200, Math.max(1, Math.floor(params.limit ?? 50)));
  const conditions = [];

  if (params.status && params.status !== "ALL" && VALID_ORDER_STATUS_SET.has(params.status)) {
    conditions.push(eq(order.status, params.status as OrderStatus));
  }

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch}%`;
    conditions.push(
      or(
        ilike(order.orderNumber, pattern),
        ilike(order.customerName, pattern),
        ilike(order.customerEmail, pattern),
        ilike(order.buyerGstin, pattern),
        ilike(order.buyerLegalName, pattern),
        ilike(invoice.invoiceNumber, pattern)
      )
    );
  }

  const rows = await db
    .select({
      order,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceType: invoice.invoiceType,
    })
    .from(order)
    .leftJoin(invoice, eq(invoice.orderId, order.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(order.createdAt))
    .limit(limit);

  if (rows.length === 0) {
    return [];
  }

  const orderIds = rows.map((r) => r.order.id);

  const [itemRows, fulfillmentRows] = await Promise.all([
    db.select().from(orderItem).where(inArray(orderItem.orderId, orderIds)),
    db
      .select()
      .from(orderFulfillment)
      .where(inArray(orderFulfillment.orderId, orderIds))
      .orderBy(desc(orderFulfillment.updatedAt), desc(orderFulfillment.createdAt)),
  ]);

  const itemsByOrder = new Map<string, AdminOrderItemDto[]>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push({
      id: item.id,
      itemId: item.itemId,
      variantId: item.variantId,
      archetype: item.archetype,
      title: item.title,
      variantName: item.variantName,
      sku: item.sku,
      hsnSacCode: item.hsnSacCode ?? null,
      gstRateBps: item.gstRateBps,
      unitPriceMinor: item.unitPriceMinor,
      quantity: item.quantity,
      lineTotalMinor: item.lineTotalMinor,
      taxMinor: item.taxMinor,
    });
    itemsByOrder.set(item.orderId, list);
  }

  const fulfillmentsByOrder = new Map<string, AdminOrderFulfillmentDto[]>();
  for (const row of fulfillmentRows) {
    const list = fulfillmentsByOrder.get(row.orderId) ?? [];
    list.push(mapFulfillmentRow(row));
    fulfillmentsByOrder.set(row.orderId, list);
  }

  return rows.map((row) => {
    const o = row.order;
    const orderFulfillments = fulfillmentsByOrder.get(o.id) ?? [];
    const latestSamagri =
      orderFulfillments.find((f) => f.fulfillmentKind === "SAMAGRI_SHIPMENT") ?? null;
    const latestPrasadam =
      orderFulfillments.find((f) => f.fulfillmentKind === "PRASADAM_DISPATCH") ?? null;

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      userId: o.userId ?? null,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone ?? null,
      currency: o.currency,
      subtotalMinor: o.subtotalMinor,
      discountMinor: o.discountMinor,
      shippingMinor: o.shippingMinor,
      taxMinor: o.taxMinor,
      totalMinor: o.totalMinor,
      taxBreakdown: o.taxBreakdown,
      couponCode: o.couponCode ?? null,
      shippingAddress: o.shippingAddress ?? null,
      prasadamAddress: o.prasadamAddress ?? null,
      buyerGstin: o.buyerGstin ?? null,
      buyerLegalName: o.buyerLegalName ?? null,
      billingStateCode: o.billingStateCode ?? null,
      requiresShipping: o.requiresShipping,
      status: o.status,
      paymentProvider: o.paymentProvider,
      providerOrderId: o.providerOrderId ?? null,
      providerPaymentId: o.providerPaymentId ?? null,
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      invoiceId: row.invoiceId ?? null,
      invoiceNumber: row.invoiceNumber ?? null,
      invoiceType: row.invoiceType ?? null,
      items: itemsByOrder.get(o.id) ?? [],
      fulfillments: orderFulfillments,
      latestFulfillments: {
        SAMAGRI_SHIPMENT: latestSamagri,
        PRASADAM_DISPATCH: latestPrasadam,
      },
    };
  });
}

/**
 * Creates or updates a Samagri shipment or Puja Prasadam dispatch record for an order,
 * stamps `dispatchedAt` / `deliveredAt`, syncs parent `order.status`, logs an immutable
 * audit entry, and optionally dispatches an idempotent `OrderShippedEmail` via Resend.
 */
export async function upsertOrderFulfillment(
  actor: AdminOrderActor,
  orderId: string,
  input: unknown
): Promise<UpsertFulfillmentResult> {
  if (!orderId?.trim()) {
    throw new AdminOrderError("Order ID is required.", 400, "INVALID_ORDER_ID");
  }

  const parsed = adminFulfillmentSchema.safeParse(input);
  if (!parsed.success) {
    throw new AdminOrderError(
      parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "),
      400,
      "VALIDATION_ERROR"
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [targetOrder] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!targetOrder) {
    throw new AdminOrderError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  const [existingFulfillment] = await db
    .select()
    .from(orderFulfillment)
    .where(
      and(
        eq(orderFulfillment.orderId, orderId),
        eq(orderFulfillment.fulfillmentKind, data.fulfillmentKind)
      )
    )
    .orderBy(desc(orderFulfillment.updatedAt))
    .limit(1);

  const now = new Date();
  const normalizedCarrier = data.carrier?.trim() ? data.carrier.trim() : null;
  const normalizedTrackingNumber = data.trackingNumber?.trim() ? data.trackingNumber.trim() : null;
  const normalizedTrackingUrl = data.trackingUrl?.trim() ? data.trackingUrl.trim() : null;
  const normalizedNotes = data.notes?.trim() ? data.notes.trim() : null;

  const isDispatchedOrBeyond =
    data.status === "DISPATCHED" || data.status === "IN_TRANSIT" || data.status === "DELIVERED";
  const dispatchedAt = existingFulfillment?.dispatchedAt
    ? existingFulfillment.dispatchedAt
    : isDispatchedOrBeyond
      ? now
      : null;

  const deliveredAt =
    data.status === "DELIVERED" ? (existingFulfillment?.deliveredAt ?? now) : null;

  let savedRow: typeof orderFulfillment.$inferSelect;

  if (existingFulfillment) {
    const [updated] = await db
      .update(orderFulfillment)
      .set({
        carrier: normalizedCarrier,
        trackingNumber: normalizedTrackingNumber,
        trackingUrl: normalizedTrackingUrl,
        status: data.status,
        dispatchedAt,
        deliveredAt,
        notes: normalizedNotes,
        updatedBy: actor.userId,
        updatedAt: now,
      })
      .where(eq(orderFulfillment.id, existingFulfillment.id))
      .returning();

    if (!updated) {
      throw new AdminOrderError("Failed to update fulfillment record.", 500, "UPDATE_FAILED");
    }
    savedRow = updated;
  } else {
    const [inserted] = await db
      .insert(orderFulfillment)
      .values({
        id: crypto.randomUUID(),
        orderId,
        fulfillmentKind: data.fulfillmentKind,
        carrier: normalizedCarrier,
        trackingNumber: normalizedTrackingNumber,
        trackingUrl: normalizedTrackingUrl,
        status: data.status,
        dispatchedAt,
        deliveredAt,
        notes: normalizedNotes,
        updatedBy: actor.userId,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!inserted) {
      throw new AdminOrderError("Failed to create fulfillment record.", 500, "CREATE_FAILED");
    }
    savedRow = inserted;
  }

  // Sync parent order status when order is in active fulfillment lifecycle
  let nextOrderStatus: OrderStatus = targetOrder.status;
  if (
    targetOrder.status === "PAID" ||
    targetOrder.status === "PROCESSING" ||
    targetOrder.status === "FULFILLED"
  ) {
    const allOrderFulfillments = await db
      .select({ status: orderFulfillment.status })
      .from(orderFulfillment)
      .where(eq(orderFulfillment.orderId, orderId));

    const allDelivered =
      allOrderFulfillments.length > 0 &&
      allOrderFulfillments.every((entry) => entry.status === "DELIVERED");

    if (data.status === "DELIVERED" && allDelivered) {
      nextOrderStatus = "FULFILLED";
    } else if (
      data.status === "PACKING" ||
      data.status === "DISPATCHED" ||
      data.status === "IN_TRANSIT" ||
      data.status === "RTO" ||
      (data.status === "DELIVERED" && !allDelivered)
    ) {
      nextOrderStatus = "PROCESSING";
    }

    if (nextOrderStatus !== targetOrder.status) {
      await db
        .update(order)
        .set({
          status: nextOrderStatus,
          updatedAt: now,
        })
        .where(eq(order.id, orderId));
    }
  }

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: existingFulfillment ? "ORDER_FULFILLMENT_UPDATED" : "ORDER_FULFILLMENT_CREATED",
    entityType: "order_fulfillment",
    entityId: savedRow.id,
    diff: {
      orderId,
      orderNumber: targetOrder.orderNumber,
      fulfillmentKind: savedRow.fulfillmentKind,
      previousStatus: existingFulfillment?.status ?? null,
      nextStatus: savedRow.status,
      carrier: savedRow.carrier,
      trackingNumber: savedRow.trackingNumber,
      previousOrderStatus: targetOrder.status,
      nextOrderStatus,
    },
    ipAddress: actor.ipAddress ?? null,
  });

  // Non-fatal idempotent Resend shipment / Prasadam notification
  let emailSent = false;
  if (data.notifyCustomer && targetOrder.customerEmail) {
    try {
      const items = await db
        .select({
          title: orderItem.title,
          variantName: orderItem.variantName,
          quantity: orderItem.quantity,
        })
        .from(orderItem)
        .where(eq(orderItem.orderId, orderId));

      const itemsSummary = items.map(
        (item) => `${item.title} (${item.variantName}) × ${item.quantity}`
      );
      const appUrl = getEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
      const accountUrl = `${appUrl}/account/orders`;
      const isPrasadam = savedRow.fulfillmentKind === "PRASADAM_DISPATCH";
      const subjectLabel = isPrasadam ? "Puja Prasadam" : "Pooja Samagri";
      const statusTitle =
        savedRow.status === "DELIVERED"
          ? "Delivered"
          : savedRow.status === "IN_TRANSIT"
            ? "In Transit"
            : savedRow.status === "PACKING"
              ? "Being Prepared"
              : savedRow.status === "RTO"
                ? "Delivery Update"
                : "Dispatched";

      const idempotencyKey = `vv-fulfillment-${savedRow.id}-${savedRow.status}-${savedRow.trackingNumber ?? "notrack"}`;

      await sendEmail({
        to: targetOrder.customerEmail,
        subject: `Vidhividhan: Your ${subjectLabel} is ${statusTitle} (${targetOrder.orderNumber})`,
        react: React.createElement(OrderShippedEmail, {
          customerName: targetOrder.customerName,
          orderNumber: targetOrder.orderNumber,
          fulfillmentKind: savedRow.fulfillmentKind,
          status: savedRow.status,
          carrier: savedRow.carrier,
          trackingNumber: savedRow.trackingNumber,
          trackingUrl: savedRow.trackingUrl,
          notes: savedRow.notes,
          itemsSummary,
          accountUrl,
        }),
        text: `Namaste ${targetOrder.customerName}, your ${subjectLabel} for Order ${targetOrder.orderNumber} is now ${statusTitle}.${
          savedRow.carrier ? ` Carrier: ${savedRow.carrier}.` : ""
        }${savedRow.trackingNumber ? ` Tracking: ${savedRow.trackingNumber}.` : ""}${
          savedRow.trackingUrl ? ` Track here: ${savedRow.trackingUrl}` : ""
        }`,
        idempotencyKey,
      });
      emailSent = true;
    } catch (err) {
      console.error("[OrderFulfillment] Non-fatal email dispatch failure:", err);
    }
  }

  return {
    fulfillment: mapFulfillmentRow(savedRow),
    orderStatus: nextOrderStatus,
    emailSent,
  };
}
