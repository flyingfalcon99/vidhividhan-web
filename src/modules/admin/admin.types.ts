import { z } from "zod";
import { CATALOG_ARCHETYPES, LIFE_GOALS } from "@/db/schema/catalog";
import { COUPON_DISCOUNT_TYPES } from "@/db/schema/commerce";
import { RITUAL_BOOKING_STATUSES } from "@/db/schema/booking";
import {
  DELIVERABLE_KINDS,
  FULFILLMENT_KINDS,
  FULFILLMENT_STATUSES,
  type DeliverableKind,
  type FulfillmentKind,
  type FulfillmentStatus,
} from "@/db/schema/operations";
import { SUPPORT_PRIORITIES, SUPPORT_STATUSES } from "@/db/schema/account";

export {
  DELIVERABLE_KINDS,
  FULFILLMENT_KINDS,
  FULFILLMENT_STATUSES,
  type DeliverableKind,
  type FulfillmentKind,
  type FulfillmentStatus,
};

export const adminCatalogItemSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  archetype: z.enum(CATALOG_ARCHETYPES),
  categoryId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(180),
  subtitle: z.string().trim().max(240).optional().nullable(),
  shortDescription: z.string().trim().min(10).max(500),
  description: z.string().trim().min(10),
  deity: z.string().trim().max(80).optional().nullable(),
  lifeGoal: z.enum(LIFE_GOALS).optional().nullable(),
  primaryImageUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  basePriceInrPaise: z.number().int().positive(),
  basePriceUsdCents: z.number().int().positive().optional().nullable(),
  hsnSacCode: z.string().trim().max(20).optional().nullable(),
  gstRateBps: z.number().int().min(0).max(2800).default(0),
  weightGrams: z.number().int().min(0).optional().nullable(),
  stockQty: z.number().int().min(0).optional().nullable(),
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
  commercialApproved: z.boolean().optional(),
  defaultVariantName: z.string().trim().min(1).max(120).optional(),
  defaultVariantSku: z.string().trim().min(2).max(80).optional(),
});

export const adminCouponSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(40),
  description: z.string().trim().min(3).max(200),
  discountType: z.enum(COUPON_DISCOUNT_TYPES),
  discountValue: z.number().int().positive(),
  minSubtotalInrPaise: z.number().int().min(0).default(0),
  maxDiscountInrPaise: z.number().int().positive().optional().nullable(),
  maxUses: z.number().int().positive().optional().nullable(),
  startsAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  active: z.boolean().default(true),
});

export const adminFulfillmentSchema = z.object({
  fulfillmentKind: z.enum(FULFILLMENT_KINDS).default("SAMAGRI_SHIPMENT"),
  carrier: z.string().trim().max(80).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  trackingUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  status: z.enum(FULFILLMENT_STATUSES),
  notes: z.string().trim().max(500).optional().nullable(),
  notifyCustomer: z.boolean().default(true),
});

export const adminAssignBookingSchema = z.object({
  assignedStaffId: z.string().trim().optional().nullable(),
  status: z.enum(RITUAL_BOOKING_STATUSES).optional(),
  livestreamUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  recordingUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
});

export const adminDeliverableSchema = z.object({
  kind: z.enum(DELIVERABLE_KINDS),
  title: z.string().trim().min(2).max(160),
  r2Key: z.string().trim().max(300).optional().nullable(),
  externalUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  visibleToDevotee: z.boolean().default(true),
  markBookingCompleted: z.boolean().default(false),
  notifyDevotee: z.boolean().default(true),
});

export const adminSupportUpdateSchema = z.object({
  status: z.enum(SUPPORT_STATUSES).optional(),
  priority: z.enum(SUPPORT_PRIORITIES).optional(),
  assignedStaffId: z.string().trim().optional().nullable(),
  resolutionNotes: z.string().trim().max(2000).optional().nullable(),
});

export interface AdminDashboardKpis {
  todaysRitualsCount: number;
  pendingFulfillmentsCount: number;
  openSupportTicketsCount: number;
  mtdRevenueInrMinor: number;
  mtdRevenueUsdMinor: number;
  totalOrdersCount: number;
}
