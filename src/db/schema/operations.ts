import { boolean, index, jsonb, text, timestamp } from "drizzle-orm/pg-core";
import { commerceSchema, user } from "./auth";
import { ritualBooking } from "./booking";
import { order } from "./commerce";

export const FULFILLMENT_KINDS = ["SAMAGRI_SHIPMENT", "PRASADAM_DISPATCH"] as const;
export type FulfillmentKind = (typeof FULFILLMENT_KINDS)[number];

export const FULFILLMENT_STATUSES = [
  "PACKING",
  "DISPATCHED",
  "IN_TRANSIT",
  "DELIVERED",
  "RTO",
] as const;
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

export const DELIVERABLE_KINDS = ["PHOTO", "VIDEO", "PDF_REPORT", "LIVESTREAM_LINK"] as const;
export type DeliverableKind = (typeof DELIVERABLE_KINDS)[number];

/**
 * F13: Physical Pooja Samagri & Puja Prasadam shipment tracking.
 */
export const orderFulfillment = commerceSchema.table(
  "order_fulfillment",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    fulfillmentKind: text("fulfillment_kind")
      .$type<FulfillmentKind>()
      .notNull()
      .default("SAMAGRI_SHIPMENT"),
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    status: text("status").$type<FulfillmentStatus>().notNull().default("PACKING"),
    dispatchedAt: timestamp("dispatched_at"),
    deliveredAt: timestamp("delivered_at"),
    notes: text("notes"),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_order_fulfillment_order").on(table.orderId)]
);

/**
 * F13: Puja completion photos, videos, Vastu/consultation PDFs & livestream links.
 */
export const ritualDeliverable = commerceSchema.table(
  "ritual_deliverable",
  {
    id: text("id").primaryKey(),
    bookingId: text("booking_id")
      .notNull()
      .references(() => ritualBooking.id, { onDelete: "cascade" }),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    kind: text("kind").$type<DeliverableKind>().notNull(),
    title: text("title").notNull(),
    r2Key: text("r2_key"),
    externalUrl: text("external_url"),
    visibleToDevotee: boolean("visible_to_devotee").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("idx_ritual_deliverable_booking").on(table.bookingId)]
);

/**
 * F13: Immutable operational & compliance audit log.
 */
export const adminAuditLog = commerceSchema.table(
  "admin_audit_log",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    diff: jsonb("diff").$type<Record<string, unknown>>().notNull().default({}),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_admin_audit_entity").on(table.entityType, table.entityId),
    index("idx_admin_audit_created").on(table.createdAt),
  ]
);
