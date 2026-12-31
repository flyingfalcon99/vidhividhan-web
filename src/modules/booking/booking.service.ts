import crypto from "node:crypto";
import * as React from "react";
import { desc, eq, inArray, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ritualBooking,
  muhuratSlot,
  type AstrologyConsultationPayload,
  type BookingArchetype,
  type RitualBookingStatus,
  type SankalpDataPayload,
} from "@/db/schema/booking";
import { catalogItem, type CatalogArchetypeMeta } from "@/db/schema/catalog";
import { order, orderItem, type OrderStatus } from "@/db/schema/commerce";
import { BookingConfirmedEmail } from "@/emails/booking-confirmed-email";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { getStorageProvider } from "@/lib/adapters/storage.adapter";
import { getEnv, isR2Configured } from "@/lib/env";
import { ADMIN_PANEL_ROLES, hasRequiredRole } from "@/modules/auth/rbac";
import {
  submitBookingIntakeSchema,
  type MuhuratSlotDto,
  type RitualBookingDto,
  type SubmitBookingIntakeInput,
} from "@/modules/booking/booking.types";
import { releaseSlotTx, reserveSlotTx, toMuhuratSlotDto } from "@/modules/booking/muhurat.service";
import {
  BookingError,
  MAHALAKSHMI_DEFAULT_GOTRA,
  computeScheduledAtUtcFromIst,
  isSinglePersonSankalpItem,
  validateAndNormalizeMahalakshmiSankalp,
  validateFloorplanUploadInput,
  type MahalakshmiSankalpInput,
} from "@/modules/booking/ritual-rules";

export { BookingError };

export interface BookingRequester {
  userId?: string | null;
  email?: string | null;
  role?: string | null;
  allowGuestByCode?: boolean;
}

const BOOKING_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MATERIALIZABLE_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "PAID",
  "PROCESSING",
  "FULFILLED",
]);
const BOOKING_ELIGIBLE_ARCHETYPES: readonly BookingArchetype[] = ["PUJA_RITUAL", "CONSULTATION"];
const NON_EDITABLE_STATUSES: ReadonlySet<RitualBookingStatus> = new Set(["COMPLETED", "CANCELLED"]);

/**
 * Generates a human-friendly booking code in format VV-BK-YYXXXX.
 */
export function generateBookingCode(now = new Date()): string {
  const yy = String(now.getUTCFullYear()).slice(-2);
  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    const byte = bytes[i] ?? 0;
    suffix += BOOKING_CODE_ALPHABET[byte % BOOKING_CODE_ALPHABET.length] ?? "A";
  }
  return `VV-BK-${yy}${suffix}`;
}

interface HydratedBookingRow {
  booking: typeof ritualBooking.$inferSelect;
  orderRow: {
    id: string;
    orderNumber: string;
    userId: string | null;
    customerEmail: string;
    customerName: string;
  };
  orderItemRow: {
    id: string;
    itemId: string;
    title: string;
    variantName: string;
  };
  slotRow: typeof muhuratSlot.$inferSelect | null;
  catalogRow: {
    slug: string;
    archetypeMeta: CatalogArchetypeMeta;
  } | null;
}

function toRitualBookingDto(row: HydratedBookingRow): RitualBookingDto {
  const requiresSinglePersonSankalp = isSinglePersonSankalpItem({
    slug: row.catalogRow?.slug ?? null,
    archetypeMeta: row.catalogRow?.archetypeMeta ?? null,
  });

  return {
    id: row.booking.id,
    bookingCode: row.booking.bookingCode,
    orderId: row.booking.orderId,
    orderNumber: row.orderRow.orderNumber,
    orderItemId: row.booking.orderItemId,
    itemTitle: row.orderItemRow.title,
    variantName: row.orderItemRow.variantName,
    itemSlug: row.catalogRow?.slug ?? null,
    requiresSinglePersonSankalp,
    archetype: row.booking.archetype,
    status: row.booking.status,
    scheduledAt: row.booking.scheduledAt ? row.booking.scheduledAt.toISOString() : null,
    muhuratSlot: row.slotRow ? toMuhuratSlotDto(row.slotRow) : null,
    sankalpData: row.booking.sankalpData ?? null,
    astrologyData: row.booking.astrologyData ?? null,
    prasadamAddressSnapshot: row.booking.prasadamAddressSnapshot ?? null,
    vastuFloorplanKey: row.booking.vastuFloorplanKey ?? null,
    vastuNotes: row.booking.vastuNotes ?? null,
    livestreamUrl: row.booking.livestreamUrl ?? null,
    recordingUrl: row.booking.recordingUrl ?? null,
    createdAt: row.booking.createdAt.toISOString(),
    updatedAt: row.booking.updatedAt.toISOString(),
  };
}

function assertCanAccessBooking(row: HydratedBookingRow, requester: BookingRequester): void {
  if (hasRequiredRole(requester.role, ADMIN_PANEL_ROLES)) {
    return;
  }

  if (
    requester.userId &&
    (row.booking.userId === requester.userId || row.orderRow.userId === requester.userId)
  ) {
    return;
  }

  if (
    requester.email &&
    row.orderRow.customerEmail.trim().toLowerCase() === requester.email.trim().toLowerCase()
  ) {
    return;
  }

  if (requester.allowGuestByCode && !row.booking.userId && !row.orderRow.userId) {
    return;
  }

  throw new BookingError("You do not have permission to access this booking.", 403, "FORBIDDEN");
}

async function fetchHydratedBookingsWhere(
  whereClause: ReturnType<typeof eq> | ReturnType<typeof or>
): Promise<HydratedBookingRow[]> {
  const db = getDb();

  const rows = await db
    .select({
      booking: ritualBooking,
      orderRow: {
        id: order.id,
        orderNumber: order.orderNumber,
        userId: order.userId,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
      },
      orderItemRow: {
        id: orderItem.id,
        itemId: orderItem.itemId,
        title: orderItem.title,
        variantName: orderItem.variantName,
      },
      slotRow: muhuratSlot,
      catalogRow: {
        slug: catalogItem.slug,
        archetypeMeta: catalogItem.archetypeMeta,
      },
    })
    .from(ritualBooking)
    .innerJoin(order, eq(ritualBooking.orderId, order.id))
    .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
    .leftJoin(muhuratSlot, eq(ritualBooking.muhuratSlotId, muhuratSlot.id))
    .leftJoin(catalogItem, eq(orderItem.itemId, catalogItem.id))
    .where(whereClause)
    .orderBy(desc(ritualBooking.createdAt));

  return rows.map((r) => ({
    booking: r.booking,
    orderRow: r.orderRow,
    orderItemRow: r.orderItemRow,
    slotRow: r.slotRow,
    catalogRow: r.catalogRow?.slug ? r.catalogRow : null,
  }));
}

function hydrateInitialSankalpFromMeta(
  itemMeta: Record<string, unknown> | null | undefined
): SankalpDataPayload | null {
  const raw = itemMeta?.sankalpData;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const devoteeName = typeof record.devoteeName === "string" ? record.devoteeName.trim() : "";
  if (!devoteeName) {
    return null;
  }

  const gotraNotKnown = record.gotraNotKnown === true;
  const rawGotra = typeof record.gotra === "string" ? record.gotra.trim() : "";
  const gotra = gotraNotKnown ? MAHALAKSHMI_DEFAULT_GOTRA : rawGotra;

  const placeOfBirth =
    typeof record.placeOfBirth === "string" ? record.placeOfBirth.trim() : undefined;
  const sameLocation = record.sameLocation === true;
  const currentLocation = sameLocation
    ? placeOfBirth
    : typeof record.currentLocation === "string"
      ? record.currentLocation.trim()
      : undefined;

  return {
    devoteeName,
    gotra: gotra || MAHALAKSHMI_DEFAULT_GOTRA,
    gotraNotKnown,
    ...(typeof record.relation === "string" && record.relation.trim()
      ? { relation: record.relation.trim() }
      : {}),
    ...(placeOfBirth ? { placeOfBirth } : {}),
    ...(currentLocation ? { currentLocation } : {}),
    sameLocation,
    ...(typeof record.nakshatra === "string" && record.nakshatra.trim()
      ? { nakshatra: record.nakshatra.trim() }
      : {}),
    ...(typeof record.rashi === "string" && record.rashi.trim()
      ? { rashi: record.rashi.trim() }
      : {}),
    ...(typeof record.sankalpIntention === "string" && record.sankalpIntention.trim()
      ? { sankalpIntention: record.sankalpIntention.trim() }
      : {}),
    ...(typeof record.preferredLanguage === "string" && record.preferredLanguage.trim()
      ? { preferredLanguage: record.preferredLanguage.trim() }
      : {}),
  };
}

function normalizeGeneralSankalp(
  input: NonNullable<SubmitBookingIntakeInput["sankalpData"]>
): SankalpDataPayload {
  const gotraNotKnown = input.gotraNotKnown === true;
  const gotra = gotraNotKnown ? MAHALAKSHMI_DEFAULT_GOTRA : input.gotra.trim();
  if (!gotra) {
    throw new BookingError(
      "Gotra is required unless you choose Kashyap Gotra.",
      400,
      "SANKALP_VALIDATION_ERROR"
    );
  }

  const placeOfBirth = input.placeOfBirth?.trim() || undefined;
  const sameLocation = input.sameLocation === true;
  const currentLocation = sameLocation ? placeOfBirth : input.currentLocation?.trim() || undefined;

  return {
    devoteeName: input.devoteeName.trim(),
    gotra,
    gotraNotKnown,
    ...(input.relation ? { relation: input.relation } : {}),
    ...(placeOfBirth ? { placeOfBirth } : {}),
    ...(currentLocation ? { currentLocation } : {}),
    sameLocation,
    ...(input.nakshatra?.trim() ? { nakshatra: input.nakshatra.trim() } : {}),
    ...(input.rashi?.trim() ? { rashi: input.rashi.trim() } : {}),
    ...(input.sankalpIntention?.trim() ? { sankalpIntention: input.sankalpIntention.trim() } : {}),
    ...(input.preferredLanguage?.trim()
      ? { preferredLanguage: input.preferredLanguage.trim() }
      : {}),
    ...(input.familyMembers && input.familyMembers.length > 0
      ? { familyMembers: input.familyMembers }
      : {}),
  };
}

/**
 * Idempotently materializes `ritual_booking` records for all PUJA_RITUAL and CONSULTATION
 * line items on a paid order. Safe to call repeatedly from payment verification & webhooks.
 */
export async function materializeBookingsForOrder(orderId: string): Promise<RitualBookingDto[]> {
  const db = getDb();

  const [orderRow] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!orderRow) {
    throw new BookingError("Order not found.", 404, "ORDER_NOT_FOUND");
  }

  if (!MATERIALIZABLE_ORDER_STATUSES.has(orderRow.status)) {
    throw new BookingError(
      "Bookings can only be materialized for paid orders.",
      409,
      "ORDER_NOT_PAID"
    );
  }

  const eligibleItems = await db.select().from(orderItem).where(eq(orderItem.orderId, orderId));

  const bookingItems = eligibleItems.filter((item) =>
    (BOOKING_ELIGIBLE_ARCHETYPES as readonly string[]).includes(item.archetype)
  );

  if (bookingItems.length === 0) {
    return [];
  }

  const now = new Date();

  for (const item of bookingItems) {
    const archetype = item.archetype as BookingArchetype;
    const initialSankalp = hydrateInitialSankalpFromMeta(item.itemMeta);
    const prasadamSnapshot =
      archetype === "PUJA_RITUAL" ? (orderRow.prasadamAddress ?? null) : null;

    await db
      .insert(ritualBooking)
      .values({
        id: `bk_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
        bookingCode: generateBookingCode(now),
        orderId: orderRow.id,
        orderItemId: item.id,
        userId: orderRow.userId,
        archetype,
        status: "PENDING_INTAKE",
        sankalpData: initialSankalp,
        prasadamAddressSnapshot: prasadamSnapshot,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: ritualBooking.orderItemId });
  }

  const hydrated = await fetchHydratedBookingsWhere(eq(ritualBooking.orderId, orderId));
  return hydrated.map(toRitualBookingDto);
}

/**
 * Fetches a single booking by primary `id` or `bookingCode` while enforcing strict ownership/staff RBAC.
 */
export async function getBookingByIdOrCode(
  idOrCode: string,
  requester: BookingRequester
): Promise<RitualBookingDto> {
  const normalized = idOrCode.trim();
  if (!normalized) {
    throw new BookingError("Booking identifier is required.", 400, "INVALID_BOOKING_ID");
  }

  const rows = await fetchHydratedBookingsWhere(
    or(eq(ritualBooking.id, normalized), eq(ritualBooking.bookingCode, normalized))
  );

  const row = rows[0];
  if (!row) {
    throw new BookingError("Booking not found.", 404, "BOOKING_NOT_FOUND");
  }

  assertCanAccessBooking(row, requester);
  return toRitualBookingDto(row);
}

/**
 * Lists all ritual & consultation bookings owned by the authenticated user.
 */
export async function listUserBookings(userId: string): Promise<RitualBookingDto[]> {
  if (!userId.trim()) {
    return [];
  }

  const rows = await fetchHydratedBookingsWhere(
    or(eq(ritualBooking.userId, userId), eq(order.userId, userId))
  );

  return rows.map(toRitualBookingDto);
}

/**
 * Submits or updates Sankalp, Astrology, Prasadam, Vastu floorplan, and Muhurat slot selection.
 * Atomically reserves the requested slot (releasing any prior slot on reschedule), transitions
 * the booking to SCHEDULED, computes UTC scheduledAt from IST slot date/time, and dispatches
 * an idempotent BookingConfirmedEmail via Resend.
 */
export async function submitBookingIntake(
  bookingId: string,
  requester: BookingRequester,
  rawInput: SubmitBookingIntakeInput
): Promise<RitualBookingDto> {
  const parsed = submitBookingIntakeSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new BookingError(
      firstIssue?.message || "Invalid booking intake details.",
      400,
      "INVALID_INTAKE_INPUT"
    );
  }

  const input = parsed.data;
  const normalizedId = bookingId.trim();
  const rows = await fetchHydratedBookingsWhere(
    or(eq(ritualBooking.id, normalizedId), eq(ritualBooking.bookingCode, normalizedId))
  );

  const existingRow = rows[0];
  if (!existingRow) {
    throw new BookingError("Booking not found.", 404, "BOOKING_NOT_FOUND");
  }

  assertCanAccessBooking(existingRow, requester);

  if (NON_EDITABLE_STATUSES.has(existingRow.booking.status)) {
    throw new BookingError(
      `Bookings in status ${existingRow.booking.status} can no longer be modified.`,
      409,
      "BOOKING_NOT_EDITABLE"
    );
  }

  const requiresSinglePersonSankalp = isSinglePersonSankalpItem({
    slug: existingRow.catalogRow?.slug ?? null,
    archetypeMeta: existingRow.catalogRow?.archetypeMeta ?? null,
  });

  let nextSankalpData: SankalpDataPayload | null = existingRow.booking.sankalpData ?? null;
  if (requiresSinglePersonSankalp) {
    const sankalpSource = (input.sankalpData ??
      existingRow.booking.sankalpData) as MahalakshmiSankalpInput | null;
    if (!sankalpSource) {
      throw new BookingError(
        "Complete single-person Sankalp details are required for this Pooja.",
        400,
        "SANKALP_VALIDATION_ERROR"
      );
    }
    nextSankalpData = validateAndNormalizeMahalakshmiSankalp(sankalpSource);
  } else if (input.sankalpData) {
    nextSankalpData = normalizeGeneralSankalp(input.sankalpData);
  }

  const nextAstrologyData: AstrologyConsultationPayload | null =
    input.astrologyData !== undefined
      ? input.astrologyData
      : (existingRow.booking.astrologyData ?? null);

  const nextPrasadamAddress =
    input.prasadamAddress !== undefined
      ? input.prasadamAddress
      : (existingRow.booking.prasadamAddressSnapshot ?? null);

  let nextFloorplanKey = existingRow.booking.vastuFloorplanKey ?? null;
  if (input.vastuFloorplanKey !== undefined) {
    const trimmedKey = input.vastuFloorplanKey.trim();
    if (trimmedKey) {
      const expectedPrefix = `private/vastu/${existingRow.booking.id}/`;
      if (!trimmedKey.startsWith(expectedPrefix)) {
        throw new BookingError(
          "Invalid floorplan storage key for this booking.",
          400,
          "INVALID_FLOORPLAN_KEY"
        );
      }
      nextFloorplanKey = trimmedKey;
    } else {
      nextFloorplanKey = null;
    }
  }

  const nextVastuNotes =
    input.vastuNotes !== undefined
      ? input.vastuNotes.trim() || null
      : (existingRow.booking.vastuNotes ?? null);

  const db = getDb();
  const previousSlotId = existingRow.booking.muhuratSlotId;
  const requestedSlotId = input.muhuratSlotId?.trim() || null;

  await db.transaction(async (tx) => {
    let nextSlotId = previousSlotId;
    let nextScheduledAt = existingRow.booking.scheduledAt;
    let slotChanged = false;

    if (requestedSlotId && requestedSlotId !== previousSlotId) {
      const reservedSlot: MuhuratSlotDto = await reserveSlotTx(
        tx,
        requestedSlotId,
        existingRow.booking.archetype
      );

      if (previousSlotId) {
        await releaseSlotTx(tx, previousSlotId);
      }

      nextSlotId = reservedSlot.id;
      nextScheduledAt = computeScheduledAtUtcFromIst(
        reservedSlot.slotDate,
        reservedSlot.startTimeIst
      );
      slotChanged = true;
    } else if (existingRow.slotRow && !nextScheduledAt) {
      nextScheduledAt = computeScheduledAtUtcFromIst(
        existingRow.slotRow.slotDate,
        existingRow.slotRow.startTimeIst
      );
    }

    const nextStatus: RitualBookingStatus =
      existingRow.booking.status === "ASSIGNED" && !slotChanged
        ? "ASSIGNED"
        : existingRow.booking.status === "IN_PROGRESS"
          ? "IN_PROGRESS"
          : "SCHEDULED";

    await tx
      .update(ritualBooking)
      .set({
        muhuratSlotId: nextSlotId,
        scheduledAt: nextScheduledAt,
        status: nextStatus,
        sankalpData: nextSankalpData,
        astrologyData: nextAstrologyData,
        prasadamAddressSnapshot: nextPrasadamAddress,
        vastuFloorplanKey: nextFloorplanKey,
        vastuNotes: nextVastuNotes,
        ...(slotChanged ? { reminder24hSentAt: null, reminder2hSentAt: null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(ritualBooking.id, existingRow.booking.id));
  });

  const updatedRows = await fetchHydratedBookingsWhere(
    eq(ritualBooking.id, existingRow.booking.id)
  );
  const updatedRow = updatedRows[0];
  if (!updatedRow) {
    throw new BookingError("Failed to reload updated booking.", 500, "BOOKING_RELOAD_FAILED");
  }

  const dto = toRitualBookingDto(updatedRow);

  // Dispatch BookingConfirmedEmail via Resend (non-fatal if email delivery fails)
  try {
    const appUrl = getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const bookingUrl = `${appUrl}/bookings/${dto.bookingCode}`;
    const idempotencyKey = `booking-confirm-${dto.id}-${dto.muhuratSlot?.id ?? "intake"}`;

    await sendEmail({
      to: updatedRow.orderRow.customerEmail,
      subject: `Booking Confirmed: ${dto.itemTitle} (${dto.bookingCode})`,
      react: React.createElement(BookingConfirmedEmail, {
        customerName: updatedRow.orderRow.customerName,
        bookingCode: dto.bookingCode,
        orderNumber: dto.orderNumber,
        itemTitle: dto.itemTitle,
        variantName: dto.variantName,
        archetype: dto.archetype,
        slotDate: dto.muhuratSlot?.slotDate ?? null,
        startTimeIst: dto.muhuratSlot?.startTimeIst ?? null,
        endTimeIst: dto.muhuratSlot?.endTimeIst ?? null,
        muhuratLabel: dto.muhuratSlot?.muhuratLabel ?? null,
        sankalpData: dto.sankalpData,
        astrologyData: dto.astrologyData,
        hasVastuFloorplan: Boolean(dto.vastuFloorplanKey),
        bookingUrl,
      }),
      idempotencyKey,
    });
  } catch (err) {
    console.error("[booking.service] Failed to send BookingConfirmedEmail:", err);
  }

  return dto;
}

export interface FloorplanUploadUrlResult {
  key: string;
  uploadUrl: string;
  expiresInSeconds: number;
}

/**
 * Validates Vastu floorplan MIME + max 10 MB size and mints a short-lived private R2 presigned PUT URL.
 * Never returns publicUrl; callers persist `key` on the booking record.
 */
export async function createFloorplanUploadUrl(
  bookingId: string,
  requester: BookingRequester,
  input: { filename?: unknown; contentType?: unknown; sizeBytes?: unknown }
): Promise<FloorplanUploadUrlResult> {
  const normalizedId = bookingId.trim();
  const rows = await fetchHydratedBookingsWhere(
    or(eq(ritualBooking.id, normalizedId), eq(ritualBooking.bookingCode, normalizedId))
  );

  const row = rows[0];
  if (!row) {
    throw new BookingError("Booking not found.", 404, "BOOKING_NOT_FOUND");
  }

  assertCanAccessBooking(row, requester);

  if (NON_EDITABLE_STATUSES.has(row.booking.status)) {
    throw new BookingError(
      "Cannot upload floorplan for a completed or cancelled booking.",
      409,
      "BOOKING_NOT_EDITABLE"
    );
  }

  const validated = validateFloorplanUploadInput(input);

  if (!isR2Configured()) {
    throw new BookingError(
      "Cloudflare R2 storage is not configured yet.",
      503,
      "STORAGE_NOT_CONFIGURED"
    );
  }

  const key = `private/vastu/${row.booking.id}/${crypto.randomUUID()}.${validated.ext}`;
  const presigned = await getStorageProvider().createPresignedUploadUrl({
    key,
    contentType: validated.contentType,
    expiresInSeconds: 300,
  });

  return {
    key: presigned.key,
    uploadUrl: presigned.uploadUrl,
    expiresInSeconds: presigned.expiresInSeconds,
  };
}

/**
 * Helper for listing multiple bookings by order IDs (used internally or by order detail views).
 */
export async function listBookingsByOrderIds(orderIds: string[]): Promise<RitualBookingDto[]> {
  if (orderIds.length === 0) return [];
  const db = getDb();
  const rows = await db
    .select({
      booking: ritualBooking,
      orderRow: {
        id: order.id,
        orderNumber: order.orderNumber,
        userId: order.userId,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
      },
      orderItemRow: {
        id: orderItem.id,
        itemId: orderItem.itemId,
        title: orderItem.title,
        variantName: orderItem.variantName,
      },
      slotRow: muhuratSlot,
      catalogRow: {
        slug: catalogItem.slug,
        archetypeMeta: catalogItem.archetypeMeta,
      },
    })
    .from(ritualBooking)
    .innerJoin(order, eq(ritualBooking.orderId, order.id))
    .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
    .leftJoin(muhuratSlot, eq(ritualBooking.muhuratSlotId, muhuratSlot.id))
    .leftJoin(catalogItem, eq(orderItem.itemId, catalogItem.id))
    .where(inArray(ritualBooking.orderId, orderIds))
    .orderBy(desc(ritualBooking.createdAt));

  return rows.map((r) =>
    toRitualBookingDto({
      booking: r.booking,
      orderRow: r.orderRow,
      orderItemRow: r.orderItemRow,
      slotRow: r.slotRow,
      catalogRow: r.catalogRow?.slug ? r.catalogRow : null,
    })
  );
}
