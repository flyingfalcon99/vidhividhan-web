import crypto from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { catalogItem, catalogVariant } from "@/db/schema/catalog";
import {
  cart,
  cartItem,
  coupon,
  fxRate,
  order,
  orderItem,
  paymentEvent,
  type PaymentProviderName,
} from "@/db/schema/commerce";
import { getPaymentProvider, verifyRazorpayHmacSignature } from "@/lib/adapters/payment.adapter";
import { getEnv } from "@/lib/env";
import type { SupportedCurrency } from "@/lib/utils";
import { DEFAULT_INR_PER_USD, resolveDisplayPrice } from "@/modules/catalog/catalog.types";
import type {
  CreateCheckoutInput,
  OrderDetailDto,
  OrderItemDto,
} from "@/modules/checkout/checkout.types";
import {
  assertAstrologyReportPurchasable,
  provisionEntitlementsForOrder,
} from "@/modules/astrology/astrology-report.service";
import { materializeBookingsForOrder } from "@/modules/booking/booking.service";
import { issueInvoiceForOrder } from "@/modules/invoicing/invoicing.service";
import { calculateOrderTaxAndTotals, calculateShippingMinor } from "@/modules/checkout/tax.service";
import { scaleFxRate, unscaleFxRate } from "@/modules/currency/currency.types";

export class CheckoutError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "CHECKOUT_ERROR") {
    super(message);
    this.name = "CheckoutError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface CheckoutPaymentPayload {
  provider: PaymentProviderName;
  keyId: string;
  providerOrderId: string;
  amountMinor: number;
  currency: SupportedCurrency;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  simulatedPaymentId?: string;
  simulatedSignature?: string;
}

export interface CreateOrderFromCartInput {
  userId?: string | null;
  sessionToken?: string | null;
  currency: SupportedCurrency;
  input: CreateCheckoutInput;
}

export interface CreateOrderFromCartResult {
  order: OrderDetailDto;
  paymentPayload: CheckoutPaymentPayload;
}

export interface VerifyAndCaptureOrderInput {
  orderId: string;
  provider: PaymentProviderName;
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
  clearCartId?: string | null;
  sessionToken?: string | null;
}

export interface HandleRazorpayWebhookInput {
  rawBody: string;
  signature: string;
  eventIdHeader?: string | null;
}

export interface HandleRazorpayWebhookResult {
  received: boolean;
  duplicate: boolean;
  eventType: string;
  orderId: string | null;
}

function generateOrderNumber(now = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `VV-${yyyy}${mm}${dd}-${suffix}`;
}

async function getLatestUsdInrRate(): Promise<{ inrPerUsd: number; rateScaled: number }> {
  const db = getDb();
  const [latest] = await db
    .select({ rateScaled: fxRate.rateScaled })
    .from(fxRate)
    .where(and(eq(fxRate.baseCurrency, "USD"), eq(fxRate.quoteCurrency, "INR")))
    .orderBy(desc(fxRate.fetchedAt))
    .limit(1);

  if (latest && latest.rateScaled > 0) {
    return {
      rateScaled: latest.rateScaled,
      inrPerUsd: unscaleFxRate(latest.rateScaled),
    };
  }

  return {
    inrPerUsd: DEFAULT_INR_PER_USD,
    rateScaled: scaleFxRate(DEFAULT_INR_PER_USD),
  };
}

async function findActiveCart(params: { userId?: string | null; sessionToken?: string | null }) {
  const db = getDb();
  const candidates: Array<{ id: string; couponCode: string | null }> = [];

  if (params.userId) {
    const [userCart] = await db
      .select({ id: cart.id, couponCode: cart.couponCode })
      .from(cart)
      .where(eq(cart.userId, params.userId))
      .orderBy(desc(cart.updatedAt))
      .limit(1);
    if (userCart) {
      candidates.push(userCart);
    }
  }

  if (params.sessionToken) {
    const [guestCart] = await db
      .select({ id: cart.id, couponCode: cart.couponCode })
      .from(cart)
      .where(eq(cart.sessionToken, params.sessionToken))
      .limit(1);
    if (guestCart && !candidates.some((c) => c.id === guestCart.id)) {
      candidates.push(guestCart);
    }
  }

  for (const candidate of candidates) {
    const [firstItem] = await db
      .select({ id: cartItem.id })
      .from(cartItem)
      .where(eq(cartItem.cartId, candidate.id))
      .limit(1);
    if (firstItem) {
      return candidate;
    }
  }

  return candidates[0] ?? null;
}

async function evaluateCouponForCheckout(params: {
  couponCode: string | null;
  subtotalMinor: number;
  subtotalInrPaise: number;
  currency: SupportedCurrency;
  inrPerUsd: number;
}): Promise<{ appliedCouponCode: string | null; discountMinor: number }> {
  const normalizedCode = params.couponCode?.trim().toUpperCase();
  if (!normalizedCode || params.subtotalMinor <= 0) {
    return { appliedCouponCode: null, discountMinor: 0 };
  }

  const db = getDb();
  const [found] = await db.select().from(coupon).where(eq(coupon.code, normalizedCode)).limit(1);

  if (!found || !found.active) {
    return { appliedCouponCode: null, discountMinor: 0 };
  }

  const now = new Date();
  if (found.startsAt && found.startsAt > now) {
    return { appliedCouponCode: null, discountMinor: 0 };
  }
  if (found.expiresAt && found.expiresAt < now) {
    return { appliedCouponCode: null, discountMinor: 0 };
  }
  if (found.maxUses !== null && found.usedCount >= found.maxUses) {
    return { appliedCouponCode: null, discountMinor: 0 };
  }
  if (params.subtotalInrPaise < found.minSubtotalInrPaise) {
    return { appliedCouponCode: null, discountMinor: 0 };
  }

  let rawDiscountMinor = 0;
  if (found.discountType === "PERCENTAGE") {
    rawDiscountMinor = Math.round((params.subtotalMinor * found.discountValue) / 100);
  } else {
    // FLAT_MINOR is stored in INR paise; convert to USD cents when checking out in USD
    rawDiscountMinor =
      params.currency === "USD"
        ? Math.round(found.discountValue / params.inrPerUsd)
        : found.discountValue;
  }

  if (found.maxDiscountInrPaise !== null && found.maxDiscountInrPaise > 0) {
    const maxCapMinor =
      params.currency === "USD"
        ? Math.round(found.maxDiscountInrPaise / params.inrPerUsd)
        : found.maxDiscountInrPaise;
    rawDiscountMinor = Math.min(rawDiscountMinor, maxCapMinor);
  }

  const discountMinor = Math.min(Math.max(0, rawDiscountMinor), params.subtotalMinor);
  return {
    appliedCouponCode: found.code,
    discountMinor,
  };
}

function mapOrderToDto(
  row: typeof order.$inferSelect,
  items: Array<typeof orderItem.$inferSelect>
): OrderDetailDto {
  const mappedItems: OrderItemDto[] = items.map((item) => ({
    id: item.id,
    itemId: item.itemId,
    variantId: item.variantId,
    archetype: item.archetype,
    title: item.title,
    variantName: item.variantName,
    sku: item.sku,
    hsnSacCode: item.hsnSacCode,
    gstRateBps: item.gstRateBps,
    unitPriceMinor: item.unitPriceMinor,
    quantity: item.quantity,
    lineTotalMinor: item.lineTotalMinor,
    taxMinor: item.taxMinor,
  }));

  return {
    id: row.id,
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    currency: row.currency,
    fxRateScaled: row.fxRateScaled,
    subtotalMinor: row.subtotalMinor,
    discountMinor: row.discountMinor,
    shippingMinor: row.shippingMinor,
    taxMinor: row.taxMinor,
    totalMinor: row.totalMinor,
    taxBreakdown: row.taxBreakdown,
    couponCode: row.couponCode,
    shippingAddress: row.shippingAddress,
    prasadamAddress: row.prasadamAddress,
    billingProfileId: row.billingProfileId,
    buyerGstin: row.buyerGstin,
    buyerLegalName: row.buyerLegalName,
    buyerRegisteredAddress: row.buyerRegisteredAddress,
    billingStateCode: row.billingStateCode,
    requiresShipping: row.requiresShipping,
    status: row.status,
    paymentProvider: row.paymentProvider,
    providerOrderId: row.providerOrderId,
    providerPaymentId: row.providerPaymentId,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    items: mappedItems,
  };
}

async function clearCartsForCheckout(params: {
  clearCartId?: string | null;
  userId?: string | null;
  sessionToken?: string | null;
}) {
  const db = getDb();
  const cartIds = new Set<string>();

  if (params.clearCartId) {
    cartIds.add(params.clearCartId);
  }

  if (params.userId) {
    const userCarts = await db
      .select({ id: cart.id })
      .from(cart)
      .where(eq(cart.userId, params.userId));
    for (const c of userCarts) {
      cartIds.add(c.id);
    }
  }

  if (params.sessionToken) {
    const guestCarts = await db
      .select({ id: cart.id })
      .from(cart)
      .where(eq(cart.sessionToken, params.sessionToken));
    for (const c of guestCarts) {
      cartIds.add(c.id);
    }
  }

  const ids = Array.from(cartIds);
  if (ids.length === 0) return;

  await db.delete(cartItem).where(inArray(cartItem.cartId, ids));
  await db
    .update(cart)
    .set({ couponCode: null, updatedAt: new Date() })
    .where(inArray(cart.id, ids));
}

/**
 * F09: Converts an active cart into an immutable `commerce.order` + `commerce.order_item`
 * snapshot and initiates a payment order via the configured `PaymentProvider`.
 */
export async function createOrderFromCart(
  params: CreateOrderFromCartInput
): Promise<CreateOrderFromCartResult> {
  const { userId = null, sessionToken = null, currency, input } = params;
  const db = getDb();

  const activeCart = await findActiveCart({ userId, sessionToken });
  if (!activeCart) {
    throw new CheckoutError("Your cart is empty.", 400, "EMPTY_CART");
  }

  const cartLines = await db
    .select({
      cartItemId: cartItem.id,
      quantity: cartItem.quantity,
      itemMeta: cartItem.itemMeta,
      itemId: catalogItem.id,
      archetype: catalogItem.archetype,
      archetypeMeta: catalogItem.archetypeMeta,
      published: catalogItem.published,
      title: catalogItem.title,
      hsnSacCode: catalogItem.hsnSacCode,
      gstRateBps: catalogItem.gstRateBps,
      weightGrams: catalogItem.weightGrams,
      variantId: catalogVariant.id,
      variantName: catalogVariant.name,
      sku: catalogVariant.sku,
      priceInrPaise: catalogVariant.priceInrPaise,
      priceUsdCents: catalogVariant.priceUsdCents,
    })
    .from(cartItem)
    .innerJoin(catalogItem, eq(cartItem.itemId, catalogItem.id))
    .innerJoin(catalogVariant, eq(cartItem.variantId, catalogVariant.id))
    .where(eq(cartItem.cartId, activeCart.id));

  if (cartLines.length === 0) {
    throw new CheckoutError("Your cart is empty.", 400, "EMPTY_CART");
  }

  for (const line of cartLines) {
    assertAstrologyReportPurchasable({
      archetype: line.archetype,
      published: line.published,
      archetypeMeta: line.archetypeMeta,
    });
  }

  const requiresShipping = cartLines.some((line) => line.archetype === "PHYSICAL_PRODUCT");
  if (requiresShipping && !input.shippingAddress) {
    throw new CheckoutError(
      "A shipping address is required when ordering physical products.",
      400,
      "SHIPPING_ADDRESS_REQUIRED"
    );
  }

  const { inrPerUsd, rateScaled } = await getLatestUsdInrRate();

  let subtotalMinor = 0;
  let subtotalInrPaise = 0;
  let totalWeightGrams = 0;

  const pricedLines = cartLines.map((line) => {
    const resolved = resolveDisplayPrice({
      priceInrPaise: line.priceInrPaise,
      priceUsdCents: line.priceUsdCents,
      currency,
      inrPerUsd,
    });
    const unitPriceMinor = resolved.minorUnits;
    const lineTotalMinor = unitPriceMinor * line.quantity;

    subtotalMinor += lineTotalMinor;
    subtotalInrPaise += line.priceInrPaise * line.quantity;
    if (line.archetype === "PHYSICAL_PRODUCT") {
      totalWeightGrams += (line.weightGrams ?? 0) * line.quantity;
    }

    return {
      ...line,
      unitPriceMinor,
      lineTotalMinor,
    };
  });

  const { appliedCouponCode, discountMinor } = await evaluateCouponForCheckout({
    couponCode: activeCart.couponCode,
    subtotalMinor,
    subtotalInrPaise,
    currency,
    inrPerUsd,
  });

  const shippingMinor = calculateShippingMinor({
    requiresShipping,
    totalWeightGrams,
    subtotalAfterDiscountMinor: subtotalMinor - discountMinor,
    currency,
  });

  const sellerStateCode = getEnv().SELLER_STATE_CODE;
  const buyerStateCode = input.billingStateCode ?? input.shippingAddress?.stateCode ?? null;

  const taxTotals = calculateOrderTaxAndTotals({
    lines: pricedLines.map((line) => ({
      id: line.variantId,
      lineTotalMinor: line.lineTotalMinor,
      gstRateBps: line.gstRateBps,
    })),
    discountMinor,
    shippingMinor,
    currency,
    sellerStateCode,
    buyerStateCode,
  });

  const lineTaxByVariantId = new Map(taxTotals.lineTaxes.map((lt) => [lt.id, lt.taxMinor]));

  const orderId = crypto.randomUUID();
  const orderNumber = generateOrderNumber();

  const paymentProvider = getPaymentProvider();
  const paymentOrder = await paymentProvider.createOrder({
    amountMinor: taxTotals.totalMinor,
    currency,
    receipt: orderNumber,
    notes: {
      orderId,
      orderNumber,
      customerEmail: input.customerEmail,
    },
  });

  const now = new Date();
  const insertedOrderValues: typeof order.$inferInsert = {
    id: orderId,
    orderNumber,
    userId,
    customerEmail: input.customerEmail,
    customerName: input.customerName,
    customerPhone: input.customerPhone ?? input.shippingAddress?.phone ?? null,
    currency,
    fxRateScaled: rateScaled,
    subtotalMinor: taxTotals.subtotalMinor,
    discountMinor: taxTotals.discountMinor,
    shippingMinor: taxTotals.shippingMinor,
    taxMinor: taxTotals.taxMinor,
    totalMinor: taxTotals.totalMinor,
    taxBreakdown: taxTotals.taxBreakdown,
    couponCode: appliedCouponCode,
    shippingAddress: input.shippingAddress ?? null,
    prasadamAddress: input.prasadamAddress ?? null,
    billingProfileId: input.billingProfileId ?? null,
    buyerGstin: input.buyerGstin?.trim() ? input.buyerGstin.trim().toUpperCase() : null,
    buyerLegalName: input.buyerLegalName?.trim() || null,
    buyerRegisteredAddress: input.buyerRegisteredAddress ?? null,
    billingStateCode: buyerStateCode,
    requiresShipping,
    status: "PENDING_PAYMENT",
    paymentProvider: paymentOrder.provider,
    providerOrderId: paymentOrder.providerOrderId,
    providerPaymentId: null,
    paidAt: null,
    createdAt: now,
    updatedAt: now,
  };

  const insertedItemValues: Array<typeof orderItem.$inferInsert> = pricedLines.map((line) => ({
    id: crypto.randomUUID(),
    orderId,
    itemId: line.itemId,
    variantId: line.variantId,
    archetype: line.archetype,
    title: line.title,
    variantName: line.variantName,
    sku: line.sku,
    hsnSacCode: line.hsnSacCode,
    gstRateBps: line.gstRateBps,
    unitPriceMinor: line.unitPriceMinor,
    quantity: line.quantity,
    lineTotalMinor: line.lineTotalMinor,
    taxMinor: lineTaxByVariantId.get(line.variantId) ?? 0,
    itemMeta: line.itemMeta ?? null,
  }));

  const [createdOrder, createdItems] = await db.transaction(async (tx) => {
    const [savedOrder] = await tx.insert(order).values(insertedOrderValues).returning();
    if (!savedOrder) {
      throw new CheckoutError("Failed to persist order record.", 500, "ORDER_CREATE_FAILED");
    }
    const savedItems = await tx.insert(orderItem).values(insertedItemValues).returning();
    return [savedOrder, savedItems] as const;
  });

  const orderDto = mapOrderToDto(createdOrder, createdItems);

  const paymentPayload: CheckoutPaymentPayload = {
    provider: paymentOrder.provider,
    keyId: paymentOrder.keyId,
    providerOrderId: paymentOrder.providerOrderId,
    amountMinor: paymentOrder.amountMinor,
    currency: paymentOrder.currency,
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
    customerName: createdOrder.customerName,
    customerEmail: createdOrder.customerEmail,
    customerPhone: createdOrder.customerPhone,
    ...(paymentOrder.simulatedPaymentId
      ? { simulatedPaymentId: paymentOrder.simulatedPaymentId }
      : {}),
    ...(paymentOrder.simulatedSignature
      ? { simulatedSignature: paymentOrder.simulatedSignature }
      : {}),
  };

  return {
    order: orderDto,
    paymentPayload,
  };
}

/**
 * Phase 3 post-payment orchestration: idempotently issues GST/USD PDF invoice,
 * materializes ritual/consultation bookings, and provisions astrology report entitlements.
 * Runs non-fatally so payment capture confirmation is never blocked by transient email/PDF errors.
 */
async function runPostPaymentOrchestration(orderId: string): Promise<void> {
  const results = await Promise.allSettled([
    issueInvoiceForOrder(orderId),
    materializeBookingsForOrder(orderId),
    provisionEntitlementsForOrder(orderId),
  ]);

  const labels = ["invoicing", "bookings", "astrology-entitlements"];
  results.forEach((res, idx) => {
    if (res.status === "rejected") {
      console.error(
        `[PostPayment:${labels[idx]}] Failed for order ${orderId}:`,
        res.reason instanceof Error ? res.reason.message : res.reason
      );
    }
  });
}

/**
 * Verifies the checkout payment signature, idempotently transitions the order to `PAID`,
 * increments coupon usage once, logs a `payment_event`, and clears the customer's cart.
 */
export async function verifyAndCaptureOrder(
  params: VerifyAndCaptureOrderInput
): Promise<OrderDetailDto> {
  const {
    orderId,
    provider,
    providerOrderId,
    providerPaymentId,
    signature,
    clearCartId = null,
    sessionToken = null,
  } = params;

  const db = getDb();

  const [existingOrder] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!existingOrder) {
    throw new CheckoutError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  if (existingOrder.paymentProvider !== provider) {
    throw new CheckoutError("Payment provider mismatch.", 400, "PROVIDER_MISMATCH");
  }

  if (existingOrder.providerOrderId !== providerOrderId) {
    throw new CheckoutError("Payment order ID mismatch.", 400, "PROVIDER_ORDER_MISMATCH");
  }

  const paymentProvider = getPaymentProvider(provider);
  const isValid = paymentProvider.verifyCheckoutSignature({
    providerOrderId,
    providerPaymentId,
    signature,
  });

  if (!isValid) {
    throw new CheckoutError("Invalid payment signature.", 400, "INVALID_SIGNATURE");
  }

  const now = new Date();

  await db.transaction(async (tx) => {
    const [transitioned] = await tx
      .update(order)
      .set({
        status: "PAID",
        providerPaymentId,
        paidAt: now,
        updatedAt: now,
      })
      .where(and(eq(order.id, orderId), eq(order.status, "PENDING_PAYMENT")))
      .returning({ id: order.id, couponCode: order.couponCode });

    if (transitioned) {
      if (transitioned.couponCode) {
        await tx
          .update(coupon)
          .set({
            usedCount: sql`${coupon.usedCount} + 1`,
            updatedAt: now,
          })
          .where(eq(coupon.code, transitioned.couponCode));
      }

      await tx
        .insert(paymentEvent)
        .values({
          id: crypto.randomUUID(),
          provider,
          providerEventId: `verify:${provider}:${providerPaymentId}`,
          eventType: "payment.verified",
          orderId,
          payload: {
            provider,
            providerOrderId,
            providerPaymentId,
            verifiedAt: now.toISOString(),
          },
          processedAt: now,
        })
        .onConflictDoNothing({ target: paymentEvent.providerEventId });
    }
  });

  await clearCartsForCheckout({
    clearCartId,
    userId: existingOrder.userId,
    sessionToken,
  });

  await runPostPaymentOrchestration(orderId);

  const updated = await getOrderById(orderId);
  if (!updated) {
    throw new CheckoutError(
      "Order could not be reloaded after capture.",
      500,
      "ORDER_RELOAD_ERROR"
    );
  }
  return updated;
}

interface RazorpayWebhookPayload {
  id?: string;
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        notes?: Record<string, string>;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

/**
 * Idempotent Razorpay webhook processor.
 * Verifies HMAC signature when `RAZORPAY_WEBHOOK_SECRET` is configured, deduplicates
 * via `commerce.payment_event.provider_event_id`, and reconciles order statuses.
 */
export async function handleRazorpayWebhook(
  params: HandleRazorpayWebhookInput
): Promise<HandleRazorpayWebhookResult> {
  const { rawBody, signature, eventIdHeader } = params;
  const env = getEnv();

  if (env.RAZORPAY_WEBHOOK_SECRET) {
    const valid = verifyRazorpayHmacSignature(rawBody, signature, env.RAZORPAY_WEBHOOK_SECRET);
    if (!valid) {
      throw new CheckoutError(
        "Invalid Razorpay webhook signature.",
        401,
        "INVALID_WEBHOOK_SIGNATURE"
      );
    }
  }

  let parsedPayload: RazorpayWebhookPayload;
  try {
    parsedPayload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    throw new CheckoutError("Invalid JSON webhook payload.", 400, "INVALID_WEBHOOK_JSON");
  }

  const eventType = typeof parsedPayload.event === "string" ? parsedPayload.event : "unknown";
  const paymentEntity = parsedPayload.payload?.payment?.entity;
  const refundEntity = parsedPayload.payload?.refund?.entity;

  const providerEventId =
    eventIdHeader?.trim() ||
    (typeof parsedPayload.id === "string" && parsedPayload.id.trim()) ||
    `${eventType}:${paymentEntity?.id ?? refundEntity?.id ?? crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 24)}`;

  const db = getDb();

  const [existingEvent] = await db
    .select({ id: paymentEvent.id, orderId: paymentEvent.orderId })
    .from(paymentEvent)
    .where(eq(paymentEvent.providerEventId, providerEventId))
    .limit(1);

  if (existingEvent) {
    return {
      received: true,
      duplicate: true,
      eventType,
      orderId: existingEvent.orderId,
    };
  }

  const providerOrderId = paymentEntity?.order_id ?? null;
  const providerPaymentId = paymentEntity?.id ?? refundEntity?.payment_id ?? null;
  const noteOrderId = paymentEntity?.notes?.orderId ?? refundEntity?.notes?.orderId ?? null;

  let matchedOrder: typeof order.$inferSelect | null = null;
  if (providerOrderId) {
    const [found] = await db
      .select()
      .from(order)
      .where(eq(order.providerOrderId, providerOrderId))
      .limit(1);
    matchedOrder = found ?? null;
  }
  if (!matchedOrder && providerPaymentId) {
    const [found] = await db
      .select()
      .from(order)
      .where(eq(order.providerPaymentId, providerPaymentId))
      .limit(1);
    matchedOrder = found ?? null;
  }
  if (!matchedOrder && noteOrderId) {
    const [found] = await db.select().from(order).where(eq(order.id, noteOrderId)).limit(1);
    matchedOrder = found ?? null;
  }

  const now = new Date();
  const provider: PaymentProviderName = matchedOrder?.paymentProvider ?? "razorpay";

  const inserted = await db.transaction(async (tx) => {
    const [savedEvent] = await tx
      .insert(paymentEvent)
      .values({
        id: crypto.randomUUID(),
        provider,
        providerEventId,
        eventType,
        orderId: matchedOrder?.id ?? null,
        payload: parsedPayload as unknown as Record<string, unknown>,
        processedAt: now,
      })
      .onConflictDoNothing({ target: paymentEvent.providerEventId })
      .returning({ id: paymentEvent.id });

    if (!savedEvent) {
      return { duplicate: true };
    }

    if (matchedOrder) {
      if (eventType === "payment.captured") {
        const [transitioned] = await tx
          .update(order)
          .set({
            status: "PAID",
            providerPaymentId: providerPaymentId ?? matchedOrder.providerPaymentId,
            paidAt: matchedOrder.paidAt ?? now,
            updatedAt: now,
          })
          .where(and(eq(order.id, matchedOrder.id), eq(order.status, "PENDING_PAYMENT")))
          .returning({ id: order.id, couponCode: order.couponCode });

        if (transitioned?.couponCode) {
          await tx
            .update(coupon)
            .set({
              usedCount: sql`${coupon.usedCount} + 1`,
              updatedAt: now,
            })
            .where(eq(coupon.code, transitioned.couponCode));
        }
      } else if (eventType === "payment.failed") {
        await tx
          .update(order)
          .set({
            status: "CANCELLED",
            updatedAt: now,
          })
          .where(and(eq(order.id, matchedOrder.id), eq(order.status, "PENDING_PAYMENT")));
      } else if (eventType === "refund.processed") {
        await tx
          .update(order)
          .set({
            status: "REFUNDED",
            updatedAt: now,
          })
          .where(
            and(
              eq(order.id, matchedOrder.id),
              inArray(order.status, ["PAID", "PROCESSING", "FULFILLED"])
            )
          );
      }
    }

    return { duplicate: false };
  });

  if (inserted.duplicate) {
    return {
      received: true,
      duplicate: true,
      eventType,
      orderId: matchedOrder?.id ?? null,
    };
  }

  if (eventType === "payment.captured" && matchedOrder) {
    if (matchedOrder.userId) {
      await clearCartsForCheckout({ userId: matchedOrder.userId });
    }
    await runPostPaymentOrchestration(matchedOrder.id);
  }

  return {
    received: true,
    duplicate: false,
    eventType,
    orderId: matchedOrder?.id ?? null,
  };
}

export async function getOrderById(orderId: string): Promise<OrderDetailDto | null> {
  const db = getDb();

  const [foundOrder] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);

  if (!foundOrder) {
    return null;
  }

  const items = await db.select().from(orderItem).where(eq(orderItem.orderId, foundOrder.id));

  return mapOrderToDto(foundOrder, items);
}

export async function listUserOrders(userId: string): Promise<OrderDetailDto[]> {
  const db = getDb();

  const orders = await db
    .select()
    .from(order)
    .where(eq(order.userId, userId))
    .orderBy(desc(order.createdAt));

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((o) => o.id);
  const allItems = await db.select().from(orderItem).where(inArray(orderItem.orderId, orderIds));

  const itemsByOrderId = new Map<string, Array<typeof orderItem.$inferSelect>>();
  for (const item of allItems) {
    const existing = itemsByOrderId.get(item.orderId) ?? [];
    existing.push(item);
    itemsByOrderId.set(item.orderId, existing);
  }

  return orders.map((o) => mapOrderToDto(o, itemsByOrderId.get(o.id) ?? []));
}
