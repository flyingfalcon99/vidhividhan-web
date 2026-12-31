import { boolean, index, integer, numeric, text, timestamp } from "drizzle-orm/pg-core";
import { commerceSchema, user } from "./auth";
import { CHART_STYLES, ritualBooking, type ChartStyle } from "./booking";
import { order } from "./commerce";

export const ADDRESS_PURPOSES = ["SHIPPING", "PRASADAM", "BOTH"] as const;
export type AddressPurpose = (typeof ADDRESS_PURPOSES)[number];

export const LIFE_EVENT_TYPES = [
  "BIRTHDAY",
  "ANNIVERSARY",
  "SHRADDHA_TITHI",
  "FESTIVAL",
  "CUSTOM",
] as const;
export type LifeEventType = (typeof LIFE_EVENT_TYPES)[number];

export const CONSENT_TYPES = [
  "SPIRITUAL_PROFILE",
  "ASTROLOGICAL_PROFILE",
  "FAMILY_PROFILES",
  "REMINDER_COMMUNICATIONS",
  "PRIVACY_TERMS",
] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export const SUPPORT_CATEGORIES = [
  "BOOKING",
  "ORDER",
  "ASTROLOGY_REPORT",
  "BILLING_GST",
  "ACCOUNT",
  "YATRA_ENQUIRY",
  "FEEDBACK",
] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const SUPPORT_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_ON_CUSTOMER",
  "RESOLVED",
  "CLOSED",
] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export const SUPPORT_PRIORITIES = ["NORMAL", "HIGH"] as const;
export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];

/**
 * F12: Independent physical Samagri shipping and Puja Prasadam delivery addresses.
 */
export const userAddress = commerceSchema.table(
  "user_address",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    addressPurpose: text("address_purpose").$type<AddressPurpose>().notNull().default("BOTH"),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    stateCode: text("state_code").notNull(),
    postalCode: text("postal_code").notNull(),
    countryCode: text("country_code").notNull().default("IN"),
    isDefaultShipping: boolean("is_default_shipping").notNull().default(false),
    isDefaultPrasadam: boolean("is_default_prasadam").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_user_address_user").on(table.userId)]
);

/**
 * F12: Reusable Devotee Spiritual Identity (Gotra, Kuldevta, Traditions) — consent-gated.
 */
export const spiritualProfile = commerceSchema.table("spiritual_profile", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  gotra: text("gotra"),
  kuldevta: text("kuldevta"),
  ishtaDevta: text("ishta_devta"),
  tradition: text("tradition"),
  preferredLanguage: text("preferred_language").notNull().default("en-IN"),
  sankalpNotes: text("sankalp_notes"),
  consentRecordedAt: timestamp("consent_recorded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * F12: Primary Devotee Birth Chart Parameters & Preferred Chart Style — consent-gated.
 */
export const astrologicalProfile = commerceSchema.table("astrological_profile", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  dob: text("dob"), // YYYY-MM-DD
  tob: text("tob"), // HH:MM
  pob: text("pob"),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  latitude: numeric("latitude", { precision: 9, scale: 6 }),
  longitude: numeric("longitude", { precision: 9, scale: 6 }),
  chartStyle: text("chart_style").$type<ChartStyle>().notNull().default(CHART_STYLES[0]),
  rashi: text("rashi"),
  nakshatra: text("nakshatra"),
  consentRecordedAt: timestamp("consent_recorded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * F12: Saved family members for 1-click Sankalp hydration & KPI count.
 */
export const familyMember = commerceSchema.table(
  "family_member",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    relation: text("relation").notNull(),
    gotra: text("gotra"),
    nakshatra: text("nakshatra"),
    rashi: text("rashi"),
    dob: text("dob"),
    tob: text("tob"),
    pob: text("pob"),
    includeInSankalp: boolean("include_in_sankalp").notNull().default(true),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_family_member_user").on(table.userId)]
);

/**
 * F12: Personal spiritual occasions — Birthdays, Anniversaries, Shraddha Tithi & Festivals.
 */
export const lifeEventReminder = commerceSchema.table(
  "life_event_reminder",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    familyMemberId: text("family_member_id").references(() => familyMember.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").$type<LifeEventType>().notNull().default("BIRTHDAY"),
    title: text("title").notNull(),
    gregorianDate: text("gregorian_date"), // MM-DD
    lunarTithi: text("lunar_tithi"),
    notifyDaysBefore: integer("notify_days_before").notNull().default(3),
    channelEmail: boolean("channel_email").notNull().default(true),
    channelSms: boolean("channel_sms").notNull().default(false),
    active: boolean("active").notNull().default(true),
    lastNotifiedAt: timestamp("last_notified_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("idx_life_event_user_active").on(table.userId, table.active)]
);

/**
 * F12: Immutable Board Compliance Gate — explicit consent audit log & data export/deletion hooks.
 */
export const userConsent = commerceSchema.table(
  "user_consent",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    consentType: text("consent_type").$type<ConsentType>().notNull(),
    granted: boolean("granted").notNull(),
    policyVersion: text("policy_version").notNull().default("2026-12-v1"),
    grantedAt: timestamp("granted_at").notNull().defaultNow(),
    revokedAt: timestamp("revoked_at"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    deletionRequestedAt: timestamp("deletion_requested_at"),
    exportRequestedAt: timestamp("export_requested_at"),
  },
  (table) => [index("idx_user_consent_user_type").on(table.userId, table.consentType)]
);

/**
 * F12: Per-channel customer notification toggles.
 */
export const notificationPreference = commerceSchema.table("notification_preference", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  bookingUpdatesEmail: boolean("booking_updates_email").notNull().default(true),
  bookingUpdatesSms: boolean("booking_updates_sms").notNull().default(false),
  reportReadyEmail: boolean("report_ready_email").notNull().default(true),
  lifeEventRemindersEmail: boolean("life_event_reminders_email").notNull().default(true),
  lifeEventRemindersSms: boolean("life_event_reminders_sms").notNull().default(false),
  festivalOccasionsEmail: boolean("festival_occasions_email").notNull().default(true),
  promotionalEmail: boolean("promotional_email").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * F12/F13: Customer Help & Support tickets + Tirth Yatra enquiries.
 */
export const supportTicket = commerceSchema.table(
  "support_ticket",
  {
    id: text("id").primaryKey(),
    ticketCode: text("ticket_code").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => order.id, { onDelete: "set null" }),
    bookingId: text("booking_id").references(() => ritualBooking.id, { onDelete: "set null" }),
    category: text("category").$type<SupportCategory>().notNull().default("ACCOUNT"),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    status: text("status").$type<SupportStatus>().notNull().default("OPEN"),
    priority: text("priority").$type<SupportPriority>().notNull().default("NORMAL"),
    assignedStaffId: text("assigned_staff_id").references(() => user.id, { onDelete: "set null" }),
    resolutionNotes: text("resolution_notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("idx_support_ticket_user_status").on(table.userId, table.status),
    index("idx_support_ticket_status_created").on(table.status, table.createdAt),
  ]
);
