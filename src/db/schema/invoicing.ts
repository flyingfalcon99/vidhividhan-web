import { boolean, index, integer, jsonb, text, timestamp } from "drizzle-orm/pg-core";
import { commerceSchema, user } from "./auth";
import { order } from "./commerce";
import type { SupportedCurrency } from "@/lib/utils";

export const INVOICE_TYPES = ["TAX_INVOICE_INR", "EXPORT_RECEIPT_USD"] as const;
export type InvoiceType = (typeof INVOICE_TYPES)[number];

export const INVOICE_TAX_MODES = [
  "INTRA_STATE_GST",
  "INTER_STATE_GST",
  "ZERO_RATED_EXPORT",
] as const;
export type InvoiceTaxMode = (typeof INVOICE_TAX_MODES)[number];

export interface RegisteredAddressSnapshot {
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
}

export interface InvoiceLineItemSnapshot {
  title: string;
  variantName: string;
  sku: string;
  hsnSacCode: string | null;
  quantity: number;
  unitPriceMinor: number;
  taxableValueMinor: number;
  gstRateBps: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  lineTotalMinor: number;
}

/**
 * F11/F12: Reusable B2B & B2C GST Billing Profiles decoupled from Samagri shipping
 * and Puja Prasadam delivery addresses.
 */
export const billingProfile = commerceSchema.table(
  "billing_profile",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    gstin: text("gstin"),
    legalName: text("legal_name").notNull(),
    registeredAddress: jsonb("registered_address").$type<RegisteredAddressSnapshot>().notNull(),
    stateCode: text("state_code").notNull(),
    countryCode: text("country_code").notNull().default("IN"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_billing_profile_user").on(table.userId)]
);

/**
 * F11: Transactional Financial-Year Invoice Counter (`SELECT ... FOR UPDATE`)
 * guaranteeing gap-free Indian GST statutory invoice numbering (`VV/26-27/0001`).
 */
export const invoiceCounter = commerceSchema.table("invoice_counter", {
  financialYear: text("financial_year").primaryKey(), // e.g. "26-27"
  lastSequence: integer("last_sequence").notNull().default(0),
  prefix: text("prefix").notNull().default("VV"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * F11: Immutable Indian GST Tax Invoice / International USD Export Receipt record
 * backed by an archived private Cloudflare R2 PDF.
 */
export const invoice = commerceSchema.table(
  "invoice",
  {
    id: text("id").primaryKey(),
    invoiceNumber: text("invoice_number").notNull().unique(),
    financialYear: text("financial_year").notNull(),
    orderId: text("order_id")
      .notNull()
      .unique()
      .references(() => order.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    billingProfileId: text("billing_profile_id").references(() => billingProfile.id, {
      onDelete: "set null",
    }),
    invoiceType: text("invoice_type").$type<InvoiceType>().notNull(),
    taxMode: text("tax_mode").$type<InvoiceTaxMode>().notNull(),
    sellerGstin: text("seller_gstin").notNull(),
    sellerStateCode: text("seller_state_code").notNull(),
    buyerGstin: text("buyer_gstin"),
    buyerLegalName: text("buyer_legal_name"),
    buyerRegisteredAddressSnapshot: jsonb(
      "buyer_registered_address_snapshot"
    ).$type<RegisteredAddressSnapshot | null>(),
    buyerStateCode: text("buyer_state_code"),
    currency: text("currency").$type<SupportedCurrency>().notNull(),
    subtotalMinor: integer("subtotal_minor").notNull(),
    discountMinor: integer("discount_minor").notNull().default(0),
    shippingMinor: integer("shipping_minor").notNull().default(0),
    cgstMinor: integer("cgst_minor").notNull().default(0),
    sgstMinor: integer("sgst_minor").notNull().default(0),
    igstMinor: integer("igst_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull(),
    lineItemsSnapshot: jsonb("line_items_snapshot")
      .$type<InvoiceLineItemSnapshot[]>()
      .notNull()
      .default([]),
    pdfR2Key: text("pdf_r2_key"),
    issuedAt: timestamp("issued_at").notNull().defaultNow(),
    emailedAt: timestamp("emailed_at"),
  },
  (table) => [
    index("idx_invoice_fy_issued").on(table.financialYear, table.issuedAt),
    index("idx_invoice_user").on(table.userId),
  ]
);
