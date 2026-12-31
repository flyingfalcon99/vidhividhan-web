import { z } from "zod";
import {
  ADDRESS_PURPOSES,
  CONSENT_TYPES,
  LIFE_EVENT_TYPES,
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  type AddressPurpose,
  type ConsentType,
  type LifeEventType,
  type SupportCategory,
  type SupportPriority,
  type SupportStatus,
} from "@/db/schema/account";
import { CHART_STYLES, type ChartStyle } from "@/db/schema/booking";
import {
  billingProfileInputSchema,
  type BillingProfileDto,
} from "@/modules/invoicing/invoicing.types";

export {
  ADDRESS_PURPOSES,
  CONSENT_TYPES,
  LIFE_EVENT_TYPES,
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  billingProfileInputSchema,
  type AddressPurpose,
  type BillingProfileDto,
  type ConsentType,
  type LifeEventType,
  type SupportCategory,
  type SupportPriority,
  type SupportStatus,
};

export const CURRENT_PRIVACY_POLICY_VERSION = "2026-12-v1";

export const spiritualProfileInputSchema = z.object({
  gotra: z.string().trim().max(120).optional().nullable(),
  kuldevta: z.string().trim().max(120).optional().nullable(),
  ishtaDevta: z.string().trim().max(120).optional().nullable(),
  tradition: z.string().trim().max(80).optional().nullable(),
  preferredLanguage: z.string().trim().min(2).max(20).default("en-IN"),
  sankalpNotes: z.string().trim().max(600).optional().nullable(),
  consentGranted: z.boolean().default(true),
});

export const astrologicalProfileInputSchema = z.object({
  dob: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .optional()
    .nullable(),
  tob: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Use HH:MM (24-hour)")
    .optional()
    .nullable(),
  pob: z.string().trim().max(150).optional().nullable(),
  timezone: z.string().trim().min(2).max(64).default("Asia/Kolkata"),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  chartStyle: z.enum(CHART_STYLES).default("NORTH_INDIAN"),
  rashi: z.string().trim().max(80).optional().nullable(),
  nakshatra: z.string().trim().max(80).optional().nullable(),
  consentGranted: z.boolean().default(true),
});

export const familyMemberInputSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  relation: z.string().trim().min(1).max(60),
  gotra: z.string().trim().max(120).optional().nullable(),
  nakshatra: z.string().trim().max(80).optional().nullable(),
  rashi: z.string().trim().max(80).optional().nullable(),
  dob: z.string().trim().max(20).optional().nullable(),
  tob: z.string().trim().max(20).optional().nullable(),
  pob: z.string().trim().max(150).optional().nullable(),
  includeInSankalp: z.boolean().default(true),
  notes: z.string().trim().max(500).optional().nullable(),
  consentGranted: z.boolean().default(true),
});

export const lifeEventReminderInputSchema = z.object({
  familyMemberId: z.string().trim().optional().nullable(),
  eventType: z.enum(LIFE_EVENT_TYPES).default("BIRTHDAY"),
  title: z.string().trim().min(2).max(140),
  gregorianDate: z
    .string()
    .trim()
    .regex(/^\d{2}-\d{2}$/, "Use MM-DD")
    .optional()
    .nullable(),
  lunarTithi: z.string().trim().max(100).optional().nullable(),
  notifyDaysBefore: z.number().int().min(0).max(30).default(3),
  channelEmail: z.boolean().default(true),
  channelSms: z.boolean().default(false),
  active: z.boolean().default(true),
});

export const userAddressInputSchema = z.object({
  label: z.string().trim().min(2).max(60),
  addressPurpose: z.enum(ADDRESS_PURPOSES).default("BOTH"),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2).max(100),
  stateCode: z.string().trim().min(2).max(16),
  postalCode: z.string().trim().min(3).max(20),
  countryCode: z.string().trim().length(2).default("IN"),
  isDefaultShipping: z.boolean().default(false),
  isDefaultPrasadam: z.boolean().default(false),
});

export const updateConsentInputSchema = z.object({
  consentType: z.enum(CONSENT_TYPES),
  granted: z.boolean(),
});

export const notificationPreferenceInputSchema = z.object({
  bookingUpdatesEmail: z.boolean().optional(),
  bookingUpdatesSms: z.boolean().optional(),
  reportReadyEmail: z.boolean().optional(),
  lifeEventRemindersEmail: z.boolean().optional(),
  lifeEventRemindersSms: z.boolean().optional(),
  festivalOccasionsEmail: z.boolean().optional(),
  promotionalEmail: z.boolean().optional(),
});

export const createSupportTicketSchema = z.object({
  orderId: z.string().trim().optional().nullable(),
  bookingId: z.string().trim().optional().nullable(),
  category: z.enum(SUPPORT_CATEGORIES).default("ACCOUNT"),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(3000),
  priority: z.enum(SUPPORT_PRIORITIES).default("NORMAL"),
});

export interface SpiritualProfileDto {
  id: string;
  gotra: string | null;
  kuldevta: string | null;
  ishtaDevta: string | null;
  tradition: string | null;
  preferredLanguage: string;
  sankalpNotes: string | null;
  consentRecordedAt: string | null;
  updatedAt: string;
}

export interface AstrologicalProfileDto {
  id: string;
  dob: string | null;
  tob: string | null;
  pob: string | null;
  timezone: string;
  latitude: number | null;
  longitude: number | null;
  chartStyle: ChartStyle;
  rashi: string | null;
  nakshatra: string | null;
  consentRecordedAt: string | null;
  updatedAt: string;
}

export interface FamilyMemberDto {
  id: string;
  fullName: string;
  relation: string;
  gotra: string | null;
  nakshatra: string | null;
  rashi: string | null;
  dob: string | null;
  tob: string | null;
  pob: string | null;
  includeInSankalp: boolean;
  notes: string | null;
  createdAt: string;
}

export interface LifeEventReminderDto {
  id: string;
  familyMemberId: string | null;
  eventType: LifeEventType;
  title: string;
  gregorianDate: string | null;
  lunarTithi: string | null;
  notifyDaysBefore: number;
  channelEmail: boolean;
  channelSms: boolean;
  active: boolean;
  createdAt: string;
}

export interface UserAddressDto {
  id: string;
  label: string;
  addressPurpose: AddressPurpose;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  stateCode: string;
  postalCode: string;
  countryCode: string;
  isDefaultShipping: boolean;
  isDefaultPrasadam: boolean;
  createdAt: string;
}

export interface UserConsentDto {
  id: string;
  consentType: ConsentType;
  granted: boolean;
  policyVersion: string;
  grantedAt: string;
  revokedAt: string | null;
  deletionRequestedAt: string | null;
  exportRequestedAt: string | null;
}

export interface NotificationPreferenceDto {
  bookingUpdatesEmail: boolean;
  bookingUpdatesSms: boolean;
  reportReadyEmail: boolean;
  lifeEventRemindersEmail: boolean;
  lifeEventRemindersSms: boolean;
  festivalOccasionsEmail: boolean;
  promotionalEmail: boolean;
  updatedAt: string;
}

export interface SupportTicketDto {
  id: string;
  ticketCode: string;
  orderId: string | null;
  bookingId: string | null;
  category: SupportCategory;
  subject: string;
  message: string;
  status: SupportStatus;
  priority: SupportPriority;
  resolutionNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccountOverviewDto {
  kpis: {
    myPoojasCount: number;
    astrologyReportsCount: number;
    ordersCount: number;
    familyProfilesCount: number;
  };
  profileCompletion: {
    spiritualConfigured: boolean;
    astrologicalConfigured: boolean;
    familyCount: number;
    addressCount: number;
    billingProfileCount: number;
  };
  recentActivity: Array<{
    id: string;
    kind: "BOOKING" | "ORDER" | "REPORT";
    title: string;
    subtitle: string;
    status: string;
    href: string;
    timestamp: string;
  }>;
  upcomingOccasions: Array<{
    id: string;
    title: string;
    dateLabel: string;
    description: string;
    pujaHref: string;
    source: "FESTIVAL" | "LIFE_EVENT";
  }>;
  activeRemindersCount: number;
}
