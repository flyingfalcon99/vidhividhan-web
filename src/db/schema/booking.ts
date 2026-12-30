import { boolean, index, integer, jsonb, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { commerceSchema, user } from "./auth";
import { catalogItem } from "./catalog";
import { order, orderItem, type AddressSnapshot } from "./commerce";

export const BOOKING_ARCHETYPES = ["PUJA_RITUAL", "CONSULTATION"] as const;
export type BookingArchetype = (typeof BOOKING_ARCHETYPES)[number];

export const RITUAL_BOOKING_STATUSES = [
  "PENDING_INTAKE",
  "SCHEDULED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "RESCHEDULED",
  "CANCELLED",
] as const;
export type RitualBookingStatus = (typeof RITUAL_BOOKING_STATUSES)[number];

export const CHART_STYLES = ["NORTH_INDIAN", "SOUTH_INDIAN"] as const;
export type ChartStyle = (typeof CHART_STYLES)[number];

export const DIGITAL_ENTITLEMENT_STATUSES = [
  "PENDING_GENERATION",
  "READY",
  "FAILED",
  "REVOKED",
] as const;
export type DigitalEntitlementStatus = (typeof DIGITAL_ENTITLEMENT_STATUSES)[number];

export interface SankalpFamilyMemberEntry {
  name: string;
  relation: string;
  gotra?: string;
  nakshatra?: string;
}

export interface BirthDetailsSnapshot {
  dob: string;
  tob: string;
  pob: string;
  timezone: string;
  latitude?: number;
  longitude?: number;
}

export interface SankalpDataPayload {
  devoteeName: string;
  gotra: string;
  gotraNotKnown?: boolean;
  relation?: string;
  placeOfBirth?: string;
  currentLocation?: string;
  sameLocation?: boolean;
  nakshatra?: string;
  rashi?: string;
  sankalpIntention?: string;
  preferredLanguage?: string;
  familyMembers?: SankalpFamilyMemberEntry[];
}

export interface AstrologyConsultationPayload {
  dob?: string;
  tob?: string;
  pob?: string;
  timezone?: string;
  chartStyle?: ChartStyle;
  questions?: string[];
  notes?: string;
}

/**
 * F10: Preferred date & auspicious Muhurat / consultation slot availability.
 */
export const muhuratSlot = commerceSchema.table(
  "muhurat_slot",
  {
    id: text("id").primaryKey(),
    archetype: text("archetype").$type<BookingArchetype>().notNull(),
    slotDate: text("slot_date").notNull(), // YYYY-MM-DD (IST)
    startTimeIst: text("start_time_ist").notNull(), // HH:MM
    endTimeIst: text("end_time_ist").notNull(), // HH:MM
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    capacity: integer("capacity").notNull().default(5),
    bookedCount: integer("booked_count").notNull().default(0),
    isAuspicious: boolean("is_auspicious").notNull().default(true),
    muhuratLabel: text("muhurat_label"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uidx_muhurat_slot_arch_date_start").on(
      table.archetype,
      table.slotDate,
      table.startTimeIst
    ),
    index("idx_muhurat_slot_date_active").on(table.slotDate, table.active),
  ]
);

/**
 * F10: Reusable Sankalp profile snapshot (1-click repeat ritual bookings).
 */
export const sankalpProfile = commerceSchema.table(
  "sankalp_profile",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Family Primary"),
    devoteeName: text("devotee_name").notNull(),
    gotra: text("gotra").notNull(),
    nakshatra: text("nakshatra"),
    rashi: text("rashi"),
    familyMembers: jsonb("family_members")
      .$type<SankalpFamilyMemberEntry[]>()
      .notNull()
      .default([]),
    birthDetails: jsonb("birth_details").$type<BirthDetailsSnapshot | null>(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_sankalp_profile_user").on(table.userId)]
);

/**
 * F10: First-class ritual & consultation booking lifecycle record.
 */
export const ritualBooking = commerceSchema.table(
  "ritual_booking",
  {
    id: text("id").primaryKey(),
    bookingCode: text("booking_code").notNull().unique(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    orderItemId: text("order_item_id")
      .notNull()
      .unique()
      .references(() => orderItem.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    archetype: text("archetype").$type<BookingArchetype>().notNull(),
    muhuratSlotId: text("muhurat_slot_id").references(() => muhuratSlot.id, {
      onDelete: "set null",
    }),
    assignedStaffId: text("assigned_staff_id").references(() => user.id, {
      onDelete: "set null",
    }),
    status: text("status").$type<RitualBookingStatus>().notNull().default("PENDING_INTAKE"),
    scheduledAt: timestamp("scheduled_at"),
    sankalpData: jsonb("sankalp_data").$type<SankalpDataPayload | null>(),
    astrologyData: jsonb("astrology_data").$type<AstrologyConsultationPayload | null>(),
    prasadamAddressSnapshot: jsonb("prasadam_address_snapshot").$type<AddressSnapshot | null>(),
    vastuFloorplanKey: text("vastu_floorplan_key"),
    vastuNotes: text("vastu_notes"),
    livestreamUrl: text("livestream_url"),
    recordingUrl: text("recording_url"),
    reminder24hSentAt: timestamp("reminder_24h_sent_at"),
    reminder2hSentAt: timestamp("reminder_2h_sent_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_ritual_booking_user_sched").on(table.userId, table.scheduledAt),
    index("idx_ritual_booking_staff_status").on(table.assignedStaffId, table.status),
    index("idx_ritual_booking_status_sched").on(table.status, table.scheduledAt),
  ]
);

/**
 * F10: Commercial Astrology Report entitlement ledger with strict ownership & payment gating.
 */
export const digitalEntitlement = commerceSchema.table(
  "digital_entitlement",
  {
    id: text("id").primaryKey(),
    entitlementCode: text("entitlement_code").notNull().unique(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    orderItemId: text("order_item_id")
      .notNull()
      .unique()
      .references(() => orderItem.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    catalogItemId: text("catalog_item_id").references(() => catalogItem.id, {
      onDelete: "set null",
    }),
    archetype: text("archetype").notNull().default("ASTROLOGY_REPORT"),
    reportType: text("report_type").notNull().default("JANAM_KUNDLI"),
    chartStyle: text("chart_style").$type<ChartStyle>().notNull().default("NORTH_INDIAN"),
    birthInputSnapshot: jsonb("birth_input_snapshot").$type<BirthDetailsSnapshot | null>(),
    providerName: text("provider_name").notNull().default("prokerala"),
    providerMode: text("provider_mode")
      .$type<"sandbox" | "production">()
      .notNull()
      .default("sandbox"),
    status: text("status")
      .$type<DigitalEntitlementStatus>()
      .notNull()
      .default("PENDING_GENERATION"),
    chartDataSnapshot: jsonb("chart_data_snapshot").$type<Record<string, unknown> | null>(),
    pdfR2Key: text("pdf_r2_key"),
    downloadCount: integer("download_count").notNull().default(0),
    lastDownloadedAt: timestamp("last_downloaded_at"),
    generatedAt: timestamp("generated_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_digital_entitlement_user_status").on(table.userId, table.status),
    index("idx_digital_entitlement_order").on(table.orderId),
  ]
);
