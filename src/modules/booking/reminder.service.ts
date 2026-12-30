import * as React from "react";
import { and, eq, gt, inArray, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/db";
import { muhuratSlot, ritualBooking, type RitualBookingStatus } from "@/db/schema/booking";
import { order, orderItem } from "@/db/schema/commerce";
import { BookingReminderEmail, type ReminderWindowType } from "@/emails/booking-reminder-email";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { getEnv } from "@/lib/env";

export const REMINDER_24H_WINDOW_MS = 24 * 60 * 60 * 1000;
export const REMINDER_2H_WINDOW_MS = 2 * 60 * 60 * 1000;

const REMINDABLE_STATUSES: readonly RitualBookingStatus[] = ["SCHEDULED", "ASSIGNED"];

export interface ReminderCandidate {
  status: RitualBookingStatus;
  scheduledAt: Date | null;
  reminder24hSentAt: Date | null;
  reminder2hSentAt: Date | null;
}

/**
 * Pure reminder window classifier:
 * - Only SCHEDULED or ASSIGNED bookings in the future qualify.
 * - Within 2 hours (0 < msUntil <= 2h) and reminder2hSentAt is null -> "2h".
 * - Within 24 hours (2h < msUntil <= 24h) and reminder24hSentAt is null -> "24h".
 * - Otherwise -> null (already sent, too early, or already started).
 */
export function classifyReminderWindow(
  candidate: ReminderCandidate,
  now = new Date()
): ReminderWindowType | null {
  if (!REMINDABLE_STATUSES.includes(candidate.status)) {
    return null;
  }
  if (!candidate.scheduledAt) {
    return null;
  }

  const msUntil = candidate.scheduledAt.getTime() - now.getTime();
  if (msUntil <= 0) {
    return null;
  }

  if (msUntil <= REMINDER_2H_WINDOW_MS) {
    return candidate.reminder2hSentAt === null ? "2h" : null;
  }

  if (msUntil <= REMINDER_24H_WINDOW_MS) {
    return candidate.reminder24hSentAt === null ? "24h" : null;
  }

  return null;
}

export interface DispatchBookingRemindersResult {
  sent24h: number;
  sent2h: number;
  errors: number;
}

/**
 * Finds SCHEDULED / ASSIGNED bookings due for 24h or 2h email reminders, sends
 * BookingReminderEmail with deterministic Resend idempotency keys, and stamps
 * `reminder24hSentAt` / `reminder2hSentAt`.
 */
export async function dispatchUpcomingBookingReminders(
  now = new Date()
): Promise<DispatchBookingRemindersResult> {
  const db = getDb();
  const windowEnd = new Date(now.getTime() + REMINDER_24H_WINDOW_MS);

  const candidates = await db
    .select({
      booking: ritualBooking,
      orderRow: {
        customerEmail: order.customerEmail,
        customerName: order.customerName,
      },
      orderItemRow: {
        title: orderItem.title,
        variantName: orderItem.variantName,
      },
      slotRow: muhuratSlot,
    })
    .from(ritualBooking)
    .innerJoin(order, eq(ritualBooking.orderId, order.id))
    .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
    .leftJoin(muhuratSlot, eq(ritualBooking.muhuratSlotId, muhuratSlot.id))
    .where(
      and(
        inArray(ritualBooking.status, [...REMINDABLE_STATUSES]),
        gt(ritualBooking.scheduledAt, now),
        lte(ritualBooking.scheduledAt, windowEnd),
        or(isNull(ritualBooking.reminder24hSentAt), isNull(ritualBooking.reminder2hSentAt))
      )
    );

  const appUrl = getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  let sent24h = 0;
  let sent2h = 0;
  let errors = 0;

  for (const row of candidates) {
    const reminderType = classifyReminderWindow(
      {
        status: row.booking.status,
        scheduledAt: row.booking.scheduledAt,
        reminder24hSentAt: row.booking.reminder24hSentAt,
        reminder2hSentAt: row.booking.reminder2hSentAt,
      },
      now
    );

    if (!reminderType || !row.booking.scheduledAt) {
      continue;
    }

    const bookingUrl = `${appUrl}/bookings/${row.booking.bookingCode}`;
    const scheduleStamp = row.booking.scheduledAt.toISOString();
    const idempotencyKey = `booking-reminder-${reminderType}-${row.booking.id}-${scheduleStamp}`;
    const subjectPrefix = reminderType === "2h" ? "Starting in 2 Hours" : "24-Hour Reminder";

    try {
      await sendEmail({
        to: row.orderRow.customerEmail,
        subject: `${subjectPrefix}: ${row.orderItemRow.title} (${row.booking.bookingCode})`,
        react: React.createElement(BookingReminderEmail, {
          customerName: row.orderRow.customerName,
          bookingCode: row.booking.bookingCode,
          itemTitle: row.orderItemRow.title,
          variantName: row.orderItemRow.variantName,
          archetype: row.booking.archetype,
          reminderType,
          slotDate: row.slotRow?.slotDate ?? null,
          startTimeIst: row.slotRow?.startTimeIst ?? null,
          endTimeIst: row.slotRow?.endTimeIst ?? null,
          muhuratLabel: row.slotRow?.muhuratLabel ?? null,
          devoteeName: row.booking.sankalpData?.devoteeName ?? null,
          gotra: row.booking.sankalpData?.gotra ?? null,
          livestreamUrl: row.booking.livestreamUrl ?? null,
          bookingUrl,
        }),
        idempotencyKey,
      });

      const sentAt = new Date();
      await db
        .update(ritualBooking)
        .set(
          reminderType === "2h"
            ? { reminder2hSentAt: sentAt, updatedAt: sentAt }
            : { reminder24hSentAt: sentAt, updatedAt: sentAt }
        )
        .where(eq(ritualBooking.id, row.booking.id));

      if (reminderType === "2h") {
        sent2h += 1;
      } else {
        sent24h += 1;
      }
    } catch (err) {
      errors += 1;
      console.error(
        `[reminder.service] Failed to send ${reminderType} reminder for booking ${row.booking.bookingCode}:`,
        err
      );
    }
  }

  return { sent24h, sent2h, errors };
}
