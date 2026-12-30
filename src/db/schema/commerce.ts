import { boolean, index, integer, jsonb, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { commerceSchema, user } from "./auth";
import { catalogItem, catalogVariant, type CatalogArchetype } from "./catalog";
import type { SupportedCurrency } from "@/lib/utils";

export const COUPON_DISCOUNT_TYPES = ["PERCENTAGE", "FLAT_MINOR"] as const;
export type CouponDiscountType = (typeof COUPON_DISCOUNT_TYPES)[number];

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "FULFILLED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_PROVIDERS = ["razorpay", "simulated"] as const;
export type PaymentProviderName = (typeof PAYMENT_PROVIDERS)[number];

export interface TaxBreakdown {
  mode: "INTRA_STATE_GST" | "INTER_STATE_GST" | "ZERO_RATED_EXPORT";
  sellerStateCode: string;
  buyerStateCode: string | null;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalTaxMinor: number;
}

export interface AddressSnapshot {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  stateCode: string;
  postalCode: string;
  countryCode: string;
}

/**
 * F07: Persisted FX rate history (USD -> INR scaled x10,000 for exact integer precision).
 * Example: 85.2500 INR per USD is stored as 852500.
 */
export const fxRate = commerceSchema.table(
  "fx_rate",
  {
    id: text("id").primaryKey(),
    baseCurrency: text("base_currency").notNull().default("USD"),
    quoteCurrency: text("quote_currency").notNull().default("INR"),
    rateScaled: integer("rate_scaled").notNull(),
    provider: text("provider").notNull(),
    fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_fx_rate_pair_fetched").on(table.baseCurrency, table.quoteCurrency, table.fetchedAt),
  ]
);

/**
 * F08: Festival & promotional coupons.
 */
export const coupon = commerceSchema.table("coupon", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
  discountType: text("discount_type").$type<CouponDiscountType>().notNull(),
  // For PERCENTAGE: 1..100 (integer percent). For FLAT_MINOR: INR paise (converted if USD).
  discountValue: integer("discount_value").notNull(),
  minSubtotalInrPaise: integer("min_subtotal_inr_paise").notNull().default(0),
  maxDiscountInrPaise: integer("max_discount_inr_paise"),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at"),
  expiresAt: timestamp("expires_at"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * F08: Hybrid Guest + Authenticated persistent shopping cart.
 */
export const cart = commerceSchema.table(
  "cart",
  {
    id: text("id").primaryKey(),
    sessionToken: text("session_token").unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    couponCode: text("coupon_code"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_cart_user").on(table.userId)]
);

export const cartItem = commerceSchema.table(
  "cart_item",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => cart.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => catalogItem.id, { onDelete: "cascade" }),
    variantId: text("variant_id")
      .notNull()
      .references(() => catalogVariant.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    itemMeta: jsonb("item_meta").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uidx_cart_item_cart_variant").on(table.cartId, table.variantId),
    index("idx_cart_item_cart").on(table.cartId),
  ]
);

/**
 * F08: Saved offerings wishlist for authenticated users.
 */
export const wishlistItem = commerceSchema.table(
  "wishlist_item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => catalogItem.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("uidx_wishlist_user_item").on(table.userId, table.itemId)]
);

/**
 * F09: Immutable Order snapshot locked at checkout time (INR paise or USD cents).
 */
export const order = commerceSchema.table(
  "order",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    customerEmail: text("customer_email").notNull(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),
    currency: text("currency").$type<SupportedCurrency>().notNull(),
    fxRateScaled: integer("fx_rate_scaled").notNull(),
    subtotalMinor: integer("subtotal_minor").notNull(),
    discountMinor: integer("discount_minor").notNull().default(0),
    shippingMinor: integer("shipping_minor").notNull().default(0),
    taxMinor: integer("tax_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull(),
    taxBreakdown: jsonb("tax_breakdown").$type<TaxBreakdown>().notNull(),
    couponCode: text("coupon_code"),
    shippingAddress: jsonb("shipping_address").$type<AddressSnapshot | null>(),
    prasadamAddress: jsonb("prasadam_address").$type<AddressSnapshot | null>(),
    billingProfileId: text("billing_profile_id"),
    buyerGstin: text("buyer_gstin"),
    buyerLegalName: text("buyer_legal_name"),
    buyerRegisteredAddress: jsonb("buyer_registered_address").$type<{
      line1: string;
      line2?: string;
      city: string;
      postalCode: string;
    } | null>(),
    billingStateCode: text("billing_state_code"),
    requiresShipping: boolean("requires_shipping").notNull().default(false),
    status: text("status").$type<OrderStatus>().notNull().default("PENDING_PAYMENT"),
    paymentProvider: text("payment_provider").$type<PaymentProviderName>().notNull(),
    providerOrderId: text("provider_order_id"),
    providerPaymentId: text("provider_payment_id"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_order_user").on(table.userId, table.createdAt),
    index("idx_order_provider_order").on(table.providerOrderId),
    index("idx_order_status").on(table.status),
  ]
);

/**
 * F09: Frozen line items per order (preserving historical titles, SKUs, HSN/SAC & tax).
 */
export const orderItem = commerceSchema.table(
  "order_item",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull(),
    variantId: text("variant_id").notNull(),
    archetype: text("archetype").$type<CatalogArchetype>().notNull(),
    title: text("title").notNull(),
    variantName: text("variant_name").notNull(),
    sku: text("sku").notNull(),
    hsnSacCode: text("hsn_sac_code"),
    gstRateBps: integer("gst_rate_bps").notNull().default(0),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalMinor: integer("line_total_minor").notNull(),
    taxMinor: integer("tax_minor").notNull().default(0),
    itemMeta: jsonb("item_meta").$type<Record<string, unknown> | null>(),
  },
  (table) => [index("idx_order_item_order").on(table.orderId)]
);

/**
 * F09: Idempotent payment & refund webhook event ledger.
 */
export const paymentEvent = commerceSchema.table(
  "payment_event",
  {
    id: text("id").primaryKey(),
    provider: text("provider").$type<PaymentProviderName>().notNull(),
    providerEventId: text("provider_event_id").notNull().unique(),
    eventType: text("event_type").notNull(),
    orderId: text("order_id").references(() => order.id, { onDelete: "set null" }),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    processedAt: timestamp("processed_at").notNull().defaultNow(),
  },
  (table) => [index("idx_payment_event_order").on(table.orderId)]
);
