import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { muhuratSlot, type BookingArchetype } from "@/db/schema/booking";
import type { MuhuratSlotDto } from "@/modules/booking/booking.types";
import { BookingError } from "@/modules/booking/ritual-rules";

export type DbOrTx = Pick<ReturnType<typeof getDb>, "select" | "insert" | "update" | "delete">;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's calendar date in Asia/Kolkata (IST) formatted as YYYY-MM-DD.
 */
export function getTodayIstDateString(now = new Date()): string {
  const istDate = new Date(now.getTime() + IST_OFFSET_MS);
  const yyyy = istDate.getUTCFullYear();
  const mm = String(istDate.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(istDate.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Adds a signed day offset to a YYYY-MM-DD calendar string without timezone drift.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = dateStr.split("-");
  const y = Number(parts[0] ?? 1970);
  const m = Number(parts[1] ?? 1);
  const d = Number(parts[2] ?? 1);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  const yyyy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function toMuhuratSlotDto(row: typeof muhuratSlot.$inferSelect): MuhuratSlotDto {
  return {
    id: row.id,
    archetype: row.archetype,
    slotDate: row.slotDate,
    startTimeIst: row.startTimeIst,
    endTimeIst: row.endTimeIst,
    timezone: row.timezone,
    capacity: row.capacity,
    bookedCount: row.bookedCount,
    availableSpots: Math.max(0, row.capacity - row.bookedCount),
    isAuspicious: row.isAuspicious,
    muhuratLabel: row.muhuratLabel,
  };
}

export interface ListAvailableSlotsParams {
  archetype?: BookingArchetype;
  fromDate?: string;
  toDate?: string;
}

/**
 * Lists active, non-full Muhurat / consultation slots within the requested IST date window.
 */
export async function listAvailableSlots(
  params: ListAvailableSlotsParams = {}
): Promise<MuhuratSlotDto[]> {
  const db = getDb();
  const todayIst = getTodayIstDateString();
  const fromDate = params.fromDate?.trim() || todayIst;
  const toDate = params.toDate?.trim() || addDaysToDateString(fromDate, 30);

  if (!ISO_DATE_RE.test(fromDate) || !ISO_DATE_RE.test(toDate)) {
    throw new BookingError(
      "fromDate and toDate must be formatted as YYYY-MM-DD.",
      400,
      "INVALID_DATE_RANGE"
    );
  }

  if (toDate < fromDate) {
    throw new BookingError("toDate cannot be earlier than fromDate.", 400, "INVALID_DATE_RANGE");
  }

  const conditions = [
    eq(muhuratSlot.active, true),
    gte(muhuratSlot.slotDate, fromDate),
    lte(muhuratSlot.slotDate, toDate),
    sql`${muhuratSlot.bookedCount} < ${muhuratSlot.capacity}`,
  ];

  if (params.archetype) {
    conditions.push(eq(muhuratSlot.archetype, params.archetype));
  }

  const rows = await db
    .select()
    .from(muhuratSlot)
    .where(and(...conditions))
    .orderBy(asc(muhuratSlot.slotDate), asc(muhuratSlot.startTimeIst));

  return rows.map(toMuhuratSlotDto);
}

/**
 * Atomically reserves one seat on a Muhurat slot inside an active DB transaction.
 * Uses conditional UPDATE ... WHERE active = true AND booked_count < capacity RETURNING *
 * to prevent double-booking under concurrency.
 *
 * Throws BookingError(409, "SLOT_FULL", alternatives) when full or inactive.
 */
export async function reserveSlotTx(
  tx: DbOrTx,
  slotId: string,
  expectedArchetype?: BookingArchetype
): Promise<MuhuratSlotDto> {
  const conditions = [
    eq(muhuratSlot.id, slotId),
    eq(muhuratSlot.active, true),
    sql`${muhuratSlot.bookedCount} < ${muhuratSlot.capacity}`,
  ];

  if (expectedArchetype) {
    conditions.push(eq(muhuratSlot.archetype, expectedArchetype));
  }

  const [reserved] = await tx
    .update(muhuratSlot)
    .set({
      bookedCount: sql`${muhuratSlot.bookedCount} + 1`,
      updatedAt: new Date(),
    })
    .where(and(...conditions))
    .returning();

  if (reserved) {
    return toMuhuratSlotDto(reserved);
  }

  const [existing] = await tx.select().from(muhuratSlot).where(eq(muhuratSlot.id, slotId)).limit(1);

  if (!existing) {
    throw new BookingError("Selected Muhurat slot was not found.", 404, "SLOT_NOT_FOUND");
  }

  if (expectedArchetype && existing.archetype !== expectedArchetype) {
    throw new BookingError(
      "Selected Muhurat slot does not match this booking type.",
      400,
      "SLOT_ARCHETYPE_MISMATCH"
    );
  }

  const alternativeRows = await tx
    .select()
    .from(muhuratSlot)
    .where(
      and(
        eq(muhuratSlot.archetype, existing.archetype),
        eq(muhuratSlot.active, true),
        gte(muhuratSlot.slotDate, existing.slotDate),
        sql`${muhuratSlot.bookedCount} < ${muhuratSlot.capacity}`
      )
    )
    .orderBy(asc(muhuratSlot.slotDate), asc(muhuratSlot.startTimeIst))
    .limit(6);

  throw new BookingError(
    "This Muhurat slot is fully booked. Please select an alternative auspicious time.",
    409,
    "SLOT_FULL",
    alternativeRows.map(toMuhuratSlotDto)
  );
}

/**
 * Releases one reserved seat on a Muhurat slot inside an active DB transaction.
 * Safely clamps booked_count at 0 so concurrent/idempotent releases never go negative.
 */
export async function releaseSlotTx(tx: DbOrTx, slotId: string): Promise<MuhuratSlotDto | null> {
  const [released] = await tx
    .update(muhuratSlot)
    .set({
      bookedCount: sql`GREATEST(${muhuratSlot.bookedCount} - 1, 0)`,
      updatedAt: new Date(),
    })
    .where(eq(muhuratSlot.id, slotId))
    .returning();

  return released ? toMuhuratSlotDto(released) : null;
}

export { BookingError };
