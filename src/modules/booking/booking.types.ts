import { z } from "zod";
import {
  BOOKING_ARCHETYPES,
  CHART_STYLES,
  RITUAL_BOOKING_STATUSES,
  type AstrologyConsultationPayload,
  type BookingArchetype,
  type RitualBookingStatus,
  type SankalpDataPayload,
} from "@/db/schema/booking";
import type { AddressSnapshot } from "@/db/schema/commerce";
import { addressSchema } from "@/modules/checkout/checkout.types";

export {
  BOOKING_ARCHETYPES,
  RITUAL_BOOKING_STATUSES,
  type BookingArchetype,
  type RitualBookingStatus,
};

/**
 * Protected legacy Mahalakshmi Booking allowlist (from active WP Snippet #39).
 */
export const MAHALAKSHMI_RELATION_OPTIONS = [
  "Self",
  "Spouse",
  "Parent",
  "Child",
  "Sibling",
  "Friend",
  "Relative",
  "Someone Else",
] as const;
export type MahalakshmiRelation = (typeof MAHALAKSHMI_RELATION_OPTIONS)[number];

/**
 * India + primary NRI diaspora country priority from active WP Snippet #37.
 */
export const PREFERRED_PHONE_COUNTRIES = [
  "IN",
  "US",
  "GB",
  "AU",
  "NZ",
  "CA",
  "AE",
  "SG",
  "DE",
  "FR",
] as const;

export const sankalpFamilyMemberSchema = z.object({
  name: z.string().trim().min(1).max(120),
  relation: z.string().trim().min(1).max(40),
  gotra: z.string().trim().max(120).optional(),
  nakshatra: z.string().trim().max(80).optional(),
});

export const sankalpDataSchema = z.object({
  devoteeName: z.string().trim().min(1, "Participant's full name is required.").max(120),
  gotra: z.string().trim().max(120).default(""),
  gotraNotKnown: z.boolean().optional().default(false),
  relation: z.enum(MAHALAKSHMI_RELATION_OPTIONS).optional(),
  placeOfBirth: z.string().trim().max(150).optional(),
  currentLocation: z.string().trim().max(150).optional(),
  sameLocation: z.boolean().optional().default(false),
  nakshatra: z.string().trim().max(80).optional(),
  rashi: z.string().trim().max(80).optional(),
  sankalpIntention: z.string().trim().max(500).optional(),
  preferredLanguage: z.string().trim().max(40).optional(),
  familyMembers: z.array(sankalpFamilyMemberSchema).max(12).optional(),
});

export const astrologyConsultationSchema = z.object({
  dob: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  tob: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Use HH:MM (24h) format")
    .optional(),
  pob: z.string().trim().max(150).optional(),
  timezone: z.string().trim().max(64).default("Asia/Kolkata"),
  chartStyle: z.enum(CHART_STYLES).default("NORTH_INDIAN"),
  questions: z.array(z.string().trim().min(1).max(300)).max(5).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const submitBookingIntakeSchema = z.object({
  muhuratSlotId: z.string().trim().min(1).optional(),
  sankalpData: sankalpDataSchema.optional(),
  astrologyData: astrologyConsultationSchema.optional(),
  prasadamAddress: addressSchema.nullable().optional(),
  vastuFloorplanKey: z.string().trim().max(300).optional(),
  vastuNotes: z.string().trim().max(1000).optional(),
});

export type SubmitBookingIntakeInput = z.infer<typeof submitBookingIntakeSchema>;

export const FLOORPLAN_ALLOWED_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const FLOORPLAN_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export const floorplanPresignSchema = z.object({
  filename: z.string().trim().min(1).max(160),
  contentType: z.enum(FLOORPLAN_ALLOWED_MIMES),
  sizeBytes: z.number().int().positive().max(FLOORPLAN_MAX_BYTES),
});

export interface MuhuratSlotDto {
  id: string;
  archetype: BookingArchetype;
  slotDate: string;
  startTimeIst: string;
  endTimeIst: string;
  timezone: string;
  capacity: number;
  bookedCount: number;
  availableSpots: number;
  isAuspicious: boolean;
  muhuratLabel: string | null;
}

export interface RitualBookingDto {
  id: string;
  bookingCode: string;
  orderId: string;
  orderNumber: string;
  orderItemId: string;
  itemTitle: string;
  variantName: string;
  itemSlug: string | null;
  requiresSinglePersonSankalp: boolean;
  archetype: BookingArchetype;
  status: RitualBookingStatus;
  scheduledAt: string | null;
  muhuratSlot: MuhuratSlotDto | null;
  sankalpData: SankalpDataPayload | null;
  astrologyData: AstrologyConsultationPayload | null;
  prasadamAddressSnapshot: AddressSnapshot | null;
  vastuFloorplanKey: string | null;
  vastuNotes: string | null;
  livestreamUrl: string | null;
  recordingUrl: string | null;
  createdAt: string;
  updatedAt: string;
}
