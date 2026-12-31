import crypto from "node:crypto";
import * as React from "react";
import { and, asc, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { user, type UserRole } from "@/db/schema/auth";
import {
  BOOKING_ARCHETYPES,
  RITUAL_BOOKING_STATUSES,
  muhuratSlot,
  ritualBooking,
  type AstrologyConsultationPayload,
  type BookingArchetype,
  type RitualBookingStatus,
  type SankalpDataPayload,
} from "@/db/schema/booking";
import { order, orderItem, type OrderStatus } from "@/db/schema/commerce";
import { ritualDeliverable, type DeliverableKind } from "@/db/schema/operations";
import { RitualCompletedEmail } from "@/emails/ritual-completed-email";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { getStorageProvider } from "@/lib/adapters/storage.adapter";
import { getEnv, isR2Configured } from "@/lib/env";
import { adminAssignBookingSchema, adminDeliverableSchema } from "@/modules/admin/admin.types";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";
import {
  ADMIN_PANEL_ROLES,
  RITUAL_STAFF_ROLES,
  hasRequiredRole,
  isAdminOrManager,
} from "@/modules/auth/rbac";

export class RitualOpsError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "RITUAL_OPS_ERROR") {
    super(message);
    this.name = "RitualOpsError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface RitualOpsActor {
  userId: string;
  role: UserRole;
  ipAddress?: string | null;
}

export interface AssignableStaffDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
}

export interface RitualDeliverableDto {
  id: string;
  bookingId: string;
  uploadedBy: string | null;
  uploadedByName: string | null;
  kind: DeliverableKind;
  title: string;
  r2Key: string | null;
  externalUrl: string | null;
  resolvedUrl: string | null;
  visibleToDevotee: boolean;
  createdAt: string;
}

export interface RitualOpsBookingDto {
  id: string;
  bookingCode: string;
  orderId: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  itemTitle: string;
  variantName: string;
  archetype: BookingArchetype;
  status: RitualBookingStatus;
  scheduledAt: string | null;
  slotDate: string | null;
  startTimeIst: string | null;
  endTimeIst: string | null;
  muhuratLabel: string | null;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  assignedStaffRole: UserRole | null;
  sankalpData: SankalpDataPayload | null;
  astrologyData: AstrologyConsultationPayload | null;
  vastuFloorplanKey: string | null;
  vastuNotes: string | null;
  livestreamUrl: string | null;
  recordingUrl: string | null;
  deliverables: RitualDeliverableDto[];
  createdAt: string;
  updatedAt: string;
}

export interface ListRitualOpsFilters {
  status?: string;
  archetype?: string;
  assignedStaffId?: string;
  search?: string;
}

const STAFF_ALLOWED_STATUS_UPDATES: ReadonlySet<RitualBookingStatus> = new Set([
  "IN_PROGRESS",
  "COMPLETED",
]);

function normalizeOptionalString(val: string | null | undefined): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function resolveDeliverableUrl(r2Key: string | null, externalUrl: string | null): string | null {
  if (externalUrl) return externalUrl;
  if (!r2Key) return null;

  if (isR2Configured()) {
    try {
      return getStorageProvider().getPublicUrl(r2Key);
    } catch {
      // Fallback below
    }
  }

  const publicUrl = getEnv().R2_PUBLIC_URL;
  if (publicUrl) {
    return `${publicUrl.replace(/\/$/, "")}/${r2Key.replace(/^\/+/, "")}`;
  }
  return null;
}

function isRitualStaffRole(role: UserRole): boolean {
  return hasRequiredRole(role, RITUAL_STAFF_ROLES);
}

/**
 * Lists all staff users eligible to be assigned to rituals or consultations:
 * pandit, astrologer, manager, and admin.
 */
export async function listStaffAssignableUsers(): Promise<AssignableStaffDto[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    })
    .from(user)
    .where(inArray(user.role, [...ADMIN_PANEL_ROLES]))
    .orderBy(asc(user.role), asc(user.name));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? null,
    role: row.role,
  }));
}

async function fetchDeliverablesForBookingIds(
  bookingIds: string[]
): Promise<Map<string, RitualDeliverableDto[]>> {
  const map = new Map<string, RitualDeliverableDto[]>();
  if (bookingIds.length === 0) return map;

  const db = getDb();
  const rows = await db
    .select({
      deliverable: ritualDeliverable,
      uploaderName: user.name,
    })
    .from(ritualDeliverable)
    .leftJoin(user, eq(ritualDeliverable.uploadedBy, user.id))
    .where(inArray(ritualDeliverable.bookingId, bookingIds))
    .orderBy(desc(ritualDeliverable.createdAt));

  for (const row of rows) {
    const dto: RitualDeliverableDto = {
      id: row.deliverable.id,
      bookingId: row.deliverable.bookingId,
      uploadedBy: row.deliverable.uploadedBy ?? null,
      uploadedByName: row.uploaderName ?? null,
      kind: row.deliverable.kind,
      title: row.deliverable.title,
      r2Key: row.deliverable.r2Key ?? null,
      externalUrl: row.deliverable.externalUrl ?? null,
      resolvedUrl: resolveDeliverableUrl(
        row.deliverable.r2Key ?? null,
        row.deliverable.externalUrl ?? null
      ),
      visibleToDevotee: row.deliverable.visibleToDevotee,
      createdAt: row.deliverable.createdAt.toISOString(),
    };
    const existing = map.get(row.deliverable.bookingId) ?? [];
    existing.push(dto);
    map.set(row.deliverable.bookingId, existing);
  }

  return map;
}

async function getHydratedBookingById(bookingId: string): Promise<RitualOpsBookingDto | null> {
  const db = getDb();
  const rows = await db
    .select({
      booking: ritualBooking,
      orderRow: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
      },
      orderItemRow: {
        title: orderItem.title,
        variantName: orderItem.variantName,
      },
      slotRow: {
        slotDate: muhuratSlot.slotDate,
        startTimeIst: muhuratSlot.startTimeIst,
        endTimeIst: muhuratSlot.endTimeIst,
        muhuratLabel: muhuratSlot.muhuratLabel,
      },
      staffRow: {
        id: user.id,
        name: user.name,
        role: user.role,
      },
    })
    .from(ritualBooking)
    .innerJoin(order, eq(ritualBooking.orderId, order.id))
    .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
    .leftJoin(muhuratSlot, eq(ritualBooking.muhuratSlotId, muhuratSlot.id))
    .leftJoin(user, eq(ritualBooking.assignedStaffId, user.id))
    .where(or(eq(ritualBooking.id, bookingId), eq(ritualBooking.bookingCode, bookingId)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const deliverablesMap = await fetchDeliverablesForBookingIds([row.booking.id]);

  return {
    id: row.booking.id,
    bookingCode: row.booking.bookingCode,
    orderId: row.booking.orderId,
    orderNumber: row.orderRow.orderNumber,
    orderStatus: row.orderRow.status,
    customerName: row.orderRow.customerName,
    customerEmail: row.orderRow.customerEmail,
    customerPhone: row.orderRow.customerPhone ?? null,
    itemTitle: row.orderItemRow.title,
    variantName: row.orderItemRow.variantName,
    archetype: row.booking.archetype,
    status: row.booking.status,
    scheduledAt: row.booking.scheduledAt ? row.booking.scheduledAt.toISOString() : null,
    slotDate: row.slotRow?.slotDate ?? null,
    startTimeIst: row.slotRow?.startTimeIst ?? null,
    endTimeIst: row.slotRow?.endTimeIst ?? null,
    muhuratLabel: row.slotRow?.muhuratLabel ?? null,
    assignedStaffId: row.booking.assignedStaffId ?? null,
    assignedStaffName: row.staffRow?.name ?? null,
    assignedStaffRole: row.staffRow?.role ?? null,
    sankalpData: row.booking.sankalpData ?? null,
    astrologyData: row.booking.astrologyData ?? null,
    vastuFloorplanKey: row.booking.vastuFloorplanKey ?? null,
    vastuNotes: row.booking.vastuNotes ?? null,
    livestreamUrl: row.booking.livestreamUrl ?? null,
    recordingUrl: row.booking.recordingUrl ?? null,
    deliverables: deliverablesMap.get(row.booking.id) ?? [],
    createdAt: row.booking.createdAt.toISOString(),
    updatedAt: row.booking.updatedAt.toISOString(),
  };
}

/**
 * Lists ritual & consultation bookings for the Admin / Staff Ritual Calendar.
 *
 * Strict Role Scoping:
 * - pandit / astrologer: ONLY bookings where `assignedStaffId === actor.userId`.
 * - admin / manager: all bookings (optionally filtered by status, archetype, staff, search).
 */
export async function listRitualOpsBookings(
  actor: { userId: string; role: UserRole },
  filters?: ListRitualOpsFilters
): Promise<RitualOpsBookingDto[]> {
  if (!hasRequiredRole(actor.role, ADMIN_PANEL_ROLES)) {
    throw new RitualOpsError("Insufficient permissions to view ritual bookings.", 403, "FORBIDDEN");
  }

  const db = getDb();
  const conditions: SQL[] = [];

  if (isRitualStaffRole(actor.role)) {
    // Strict staff scoping: pandits & astrologers only ever see their own assigned rituals.
    conditions.push(eq(ritualBooking.assignedStaffId, actor.userId));
  } else if (filters?.assignedStaffId && filters.assignedStaffId !== "ALL") {
    if (filters.assignedStaffId === "UNASSIGNED") {
      conditions.push(sql`${ritualBooking.assignedStaffId} IS NULL`);
    } else {
      conditions.push(eq(ritualBooking.assignedStaffId, filters.assignedStaffId));
    }
  }

  if (
    filters?.status &&
    filters.status !== "ALL" &&
    (RITUAL_BOOKING_STATUSES as readonly string[]).includes(filters.status)
  ) {
    conditions.push(eq(ritualBooking.status, filters.status as RitualBookingStatus));
  }

  if (
    filters?.archetype &&
    filters.archetype !== "ALL" &&
    (BOOKING_ARCHETYPES as readonly string[]).includes(filters.archetype)
  ) {
    conditions.push(eq(ritualBooking.archetype, filters.archetype as BookingArchetype));
  }

  const query = db
    .select({
      booking: ritualBooking,
      orderRow: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
      },
      orderItemRow: {
        title: orderItem.title,
        variantName: orderItem.variantName,
      },
      slotRow: {
        slotDate: muhuratSlot.slotDate,
        startTimeIst: muhuratSlot.startTimeIst,
        endTimeIst: muhuratSlot.endTimeIst,
        muhuratLabel: muhuratSlot.muhuratLabel,
      },
      staffRow: {
        id: user.id,
        name: user.name,
        role: user.role,
      },
    })
    .from(ritualBooking)
    .innerJoin(order, eq(ritualBooking.orderId, order.id))
    .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
    .leftJoin(muhuratSlot, eq(ritualBooking.muhuratSlotId, muhuratSlot.id))
    .leftJoin(user, eq(ritualBooking.assignedStaffId, user.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${ritualBooking.scheduledAt} ASC NULLS LAST`, desc(ritualBooking.createdAt));

  const rows = await query;
  const deliverablesMap = await fetchDeliverablesForBookingIds(rows.map((r) => r.booking.id));

  let results: RitualOpsBookingDto[] = rows.map((row) => ({
    id: row.booking.id,
    bookingCode: row.booking.bookingCode,
    orderId: row.booking.orderId,
    orderNumber: row.orderRow.orderNumber,
    orderStatus: row.orderRow.status,
    customerName: row.orderRow.customerName,
    customerEmail: row.orderRow.customerEmail,
    customerPhone: row.orderRow.customerPhone ?? null,
    itemTitle: row.orderItemRow.title,
    variantName: row.orderItemRow.variantName,
    archetype: row.booking.archetype,
    status: row.booking.status,
    scheduledAt: row.booking.scheduledAt ? row.booking.scheduledAt.toISOString() : null,
    slotDate: row.slotRow?.slotDate ?? null,
    startTimeIst: row.slotRow?.startTimeIst ?? null,
    endTimeIst: row.slotRow?.endTimeIst ?? null,
    muhuratLabel: row.slotRow?.muhuratLabel ?? null,
    assignedStaffId: row.booking.assignedStaffId ?? null,
    assignedStaffName: row.staffRow?.name ?? null,
    assignedStaffRole: row.staffRow?.role ?? null,
    sankalpData: row.booking.sankalpData ?? null,
    astrologyData: row.booking.astrologyData ?? null,
    vastuFloorplanKey: row.booking.vastuFloorplanKey ?? null,
    vastuNotes: row.booking.vastuNotes ?? null,
    livestreamUrl: row.booking.livestreamUrl ?? null,
    recordingUrl: row.booking.recordingUrl ?? null,
    deliverables: deliverablesMap.get(row.booking.id) ?? [],
    createdAt: row.booking.createdAt.toISOString(),
    updatedAt: row.booking.updatedAt.toISOString(),
  }));

  const search = filters?.search?.trim().toLowerCase();
  if (search) {
    results = results.filter((b) => {
      const haystacks = [
        b.bookingCode,
        b.orderNumber,
        b.itemTitle,
        b.customerName,
        b.customerEmail,
        b.sankalpData?.devoteeName ?? "",
        b.sankalpData?.gotra ?? "",
        b.assignedStaffName ?? "",
      ];
      return haystacks.some((h) => h.toLowerCase().includes(search));
    });
  }

  return results;
}

/**
 * Assigns a Pandit / Astrologer and/or updates booking status and livestream/recording URLs.
 *
 * RBAC:
 * - admin / manager: can assign/reassign `assignedStaffId`, set any status, update links.
 * - pandit / astrologer: ONLY on bookings assigned to `actor.userId`, cannot change
 *   `assignedStaffId`, and may only update `status` to `IN_PROGRESS` or `COMPLETED`
 *   along with `livestreamUrl` / `recordingUrl`.
 */
export async function assignBookingStaffAndStatus(
  actor: RitualOpsActor,
  bookingId: string,
  input: unknown
): Promise<RitualOpsBookingDto> {
  if (!hasRequiredRole(actor.role, ADMIN_PANEL_ROLES)) {
    throw new RitualOpsError(
      "Insufficient permissions to update ritual bookings.",
      403,
      "FORBIDDEN"
    );
  }

  const parsed = adminAssignBookingSchema.safeParse(input);
  if (!parsed.success) {
    throw new RitualOpsError(
      parsed.error.issues[0]?.message ?? "Invalid booking assignment payload.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(ritualBooking)
    .where(or(eq(ritualBooking.id, bookingId), eq(ritualBooking.bookingCode, bookingId)))
    .limit(1);

  if (!existing) {
    throw new RitualOpsError("Ritual booking not found.", 404, "NOT_FOUND");
  }

  const canManageAll = isAdminOrManager(actor.role);
  const data = parsed.data;

  if (!canManageAll) {
    if (existing.assignedStaffId !== actor.userId) {
      throw new RitualOpsError(
        "You can only update ritual bookings assigned to you.",
        403,
        "FORBIDDEN"
      );
    }

    if (data.assignedStaffId !== undefined) {
      const requestedStaffId = normalizeOptionalString(data.assignedStaffId);
      if (requestedStaffId !== (existing.assignedStaffId ?? null)) {
        throw new RitualOpsError(
          "Only admins or managers can assign or reassign staff.",
          403,
          "FORBIDDEN"
        );
      }
    }

    if (
      data.status !== undefined &&
      data.status !== existing.status &&
      !STAFF_ALLOWED_STATUS_UPDATES.has(data.status)
    ) {
      throw new RitualOpsError(
        "Assigned Pandits and Astrologers may only update status to IN_PROGRESS or COMPLETED.",
        403,
        "FORBIDDEN"
      );
    }
  }

  const updates: Partial<typeof ritualBooking.$inferInsert> = {
    updatedAt: new Date(),
  };
  const diff: Record<string, unknown> = {
    bookingCode: existing.bookingCode,
  };

  let resolvedAssignedStaffId = existing.assignedStaffId ?? null;
  if (canManageAll && data.assignedStaffId !== undefined) {
    const nextStaffId = normalizeOptionalString(data.assignedStaffId);
    if (nextStaffId) {
      const [staffUser] = await db
        .select({ id: user.id, role: user.role, name: user.name })
        .from(user)
        .where(eq(user.id, nextStaffId))
        .limit(1);

      if (!staffUser || !hasRequiredRole(staffUser.role, ADMIN_PANEL_ROLES)) {
        throw new RitualOpsError(
          "Selected user is not an eligible staff member.",
          400,
          "INVALID_STAFF"
        );
      }
    }

    if (nextStaffId !== (existing.assignedStaffId ?? null)) {
      updates.assignedStaffId = nextStaffId;
      resolvedAssignedStaffId = nextStaffId;
      diff.assignedStaffId = {
        from: existing.assignedStaffId ?? null,
        to: nextStaffId,
      };
    }
  }

  let nextStatus: RitualBookingStatus | undefined = data.status;
  if (
    nextStatus === undefined &&
    canManageAll &&
    resolvedAssignedStaffId &&
    !existing.assignedStaffId &&
    existing.status === "SCHEDULED"
  ) {
    // Auto-advance newly assigned SCHEDULED rituals to ASSIGNED when status wasn't explicitly set
    nextStatus = "ASSIGNED";
  }

  if (nextStatus !== undefined && nextStatus !== existing.status) {
    updates.status = nextStatus;
    diff.status = { from: existing.status, to: nextStatus };
  }

  if (data.livestreamUrl !== undefined) {
    const nextLivestream = normalizeOptionalString(data.livestreamUrl);
    if (nextLivestream !== (existing.livestreamUrl ?? null)) {
      updates.livestreamUrl = nextLivestream;
      diff.livestreamUrl = {
        from: existing.livestreamUrl ?? null,
        to: nextLivestream,
      };
    }
  }

  if (data.recordingUrl !== undefined) {
    const nextRecording = normalizeOptionalString(data.recordingUrl);
    if (nextRecording !== (existing.recordingUrl ?? null)) {
      updates.recordingUrl = nextRecording;
      diff.recordingUrl = {
        from: existing.recordingUrl ?? null,
        to: nextRecording,
      };
    }
  }

  await db.update(ritualBooking).set(updates).where(eq(ritualBooking.id, existing.id));

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "RITUAL_BOOKING_UPDATED",
    entityType: "ritual_booking",
    entityId: existing.id,
    diff,
    ipAddress: actor.ipAddress ?? null,
  });

  const hydrated = await getHydratedBookingById(existing.id);
  if (!hydrated) {
    throw new RitualOpsError("Failed to reload updated booking.", 500, "RELOAD_FAILED");
  }
  return hydrated;
}

export interface AddDeliverableResult {
  deliverable: RitualDeliverableDto;
  booking: RitualOpsBookingDto;
  emailSent: boolean;
}

/**
 * Attaches a Puja completion photo, video, PDF report, or livestream link deliverable
 * to a ritual booking, optionally marks the booking COMPLETED, writes an audit log,
 * and sends a non-fatal idempotent RitualCompletedEmail to the devotee.
 */
export async function addRitualDeliverable(
  actor: RitualOpsActor,
  bookingId: string,
  input: unknown
): Promise<AddDeliverableResult> {
  if (!hasRequiredRole(actor.role, ADMIN_PANEL_ROLES)) {
    throw new RitualOpsError("Insufficient permissions to upload deliverables.", 403, "FORBIDDEN");
  }

  const parsed = adminDeliverableSchema.safeParse(input);
  if (!parsed.success) {
    throw new RitualOpsError(
      parsed.error.issues[0]?.message ?? "Invalid deliverable payload.",
      400,
      "VALIDATION_ERROR"
    );
  }

  const data = parsed.data;
  const normalizedR2Key = normalizeOptionalString(data.r2Key);
  const normalizedExternalUrl = normalizeOptionalString(data.externalUrl);

  if (!normalizedR2Key && !normalizedExternalUrl) {
    throw new RitualOpsError(
      "Provide either an uploaded file (R2 key) or an external link URL.",
      400,
      "MISSING_DELIVERABLE_ASSET"
    );
  }

  const db = getDb();
  const rows = await db
    .select({
      booking: ritualBooking,
      orderRow: {
        customerName: order.customerName,
        customerEmail: order.customerEmail,
      },
      orderItemRow: {
        title: orderItem.title,
        variantName: orderItem.variantName,
      },
    })
    .from(ritualBooking)
    .innerJoin(order, eq(ritualBooking.orderId, order.id))
    .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
    .where(or(eq(ritualBooking.id, bookingId), eq(ritualBooking.bookingCode, bookingId)))
    .limit(1);

  const row = rows[0];
  if (!row) {
    throw new RitualOpsError("Ritual booking not found.", 404, "NOT_FOUND");
  }

  const canManageAll = isAdminOrManager(actor.role);
  if (!canManageAll && row.booking.assignedStaffId !== actor.userId) {
    throw new RitualOpsError(
      "You can only upload deliverables for bookings assigned to you.",
      403,
      "FORBIDDEN"
    );
  }

  const deliverableId = crypto.randomUUID();
  const now = new Date();

  await db.insert(ritualDeliverable).values({
    id: deliverableId,
    bookingId: row.booking.id,
    uploadedBy: actor.userId,
    kind: data.kind,
    title: data.title,
    r2Key: normalizedR2Key,
    externalUrl: normalizedExternalUrl,
    visibleToDevotee: data.visibleToDevotee,
    createdAt: now,
  });

  if (data.markBookingCompleted && row.booking.status !== "COMPLETED") {
    await db
      .update(ritualBooking)
      .set({
        status: "COMPLETED",
        updatedAt: now,
      })
      .where(eq(ritualBooking.id, row.booking.id));
  }

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "RITUAL_DELIVERABLE_UPLOADED",
    entityType: "ritual_deliverable",
    entityId: deliverableId,
    diff: {
      bookingId: row.booking.id,
      bookingCode: row.booking.bookingCode,
      kind: data.kind,
      title: data.title,
      r2Key: normalizedR2Key,
      externalUrl: normalizedExternalUrl,
      visibleToDevotee: data.visibleToDevotee,
      markBookingCompleted: data.markBookingCompleted,
    },
    ipAddress: actor.ipAddress ?? null,
  });

  let emailSent = false;
  if (data.notifyDevotee && row.orderRow.customerEmail) {
    const appUrl = getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const bookingsUrl = `${appUrl}/account/bookings`;
    const deliverableUrl = resolveDeliverableUrl(normalizedR2Key, normalizedExternalUrl);
    const subjectPrefix = data.markBookingCompleted
      ? "Ritual Completed"
      : "New Ritual Deliverable Ready";

    try {
      await sendEmail({
        to: row.orderRow.customerEmail,
        subject: `${subjectPrefix}: ${row.orderItemRow.title} (${row.booking.bookingCode})`,
        react: React.createElement(RitualCompletedEmail, {
          customerName: row.orderRow.customerName,
          bookingCode: row.booking.bookingCode,
          itemTitle: row.orderItemRow.title,
          variantName: row.orderItemRow.variantName,
          archetype: row.booking.archetype,
          deliverableKind: data.kind,
          deliverableTitle: data.title,
          deliverableUrl,
          devoteeName: row.booking.sankalpData?.devoteeName ?? null,
          gotra: row.booking.sankalpData?.gotra ?? null,
          markedCompleted: data.markBookingCompleted,
          bookingsUrl,
        }),
        idempotencyKey: `ritual-deliverable-${deliverableId}`,
      });
      emailSent = true;
    } catch (err) {
      console.error(
        `[ritual-ops.service] Non-fatal email failure for deliverable ${deliverableId} on booking ${row.booking.bookingCode}:`,
        err
      );
    }
  }

  const hydratedBooking = await getHydratedBookingById(row.booking.id);
  if (!hydratedBooking) {
    throw new RitualOpsError("Failed to reload booking after upload.", 500, "RELOAD_FAILED");
  }

  const createdDeliverable = hydratedBooking.deliverables.find((d) => d.id === deliverableId) ?? {
    id: deliverableId,
    bookingId: row.booking.id,
    uploadedBy: actor.userId,
    uploadedByName: null,
    kind: data.kind,
    title: data.title,
    r2Key: normalizedR2Key,
    externalUrl: normalizedExternalUrl,
    resolvedUrl: resolveDeliverableUrl(normalizedR2Key, normalizedExternalUrl),
    visibleToDevotee: data.visibleToDevotee,
    createdAt: now.toISOString(),
  };

  return {
    deliverable: createdDeliverable,
    booking: hydratedBooking,
    emailSent,
  };
}
