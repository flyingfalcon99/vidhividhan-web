import crypto from "node:crypto";
import { and, desc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { supportTicket } from "@/db/schema/account";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { order } from "@/db/schema/commerce";
import { ritualBooking } from "@/db/schema/booking";
import { createSupportTicketSchema, type SupportTicketDto } from "./account.types";

const TICKET_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export class SupportServiceError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "SupportServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function generateSupportTicketCode(now = new Date()): string {
  const yy = String(now.getUTCFullYear()).slice(-2);
  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = (bytes[i] ?? 0) % TICKET_CODE_ALPHABET.length;
    suffix += TICKET_CODE_ALPHABET[idx];
  }
  return `VV-SUP-${yy}${suffix}`;
}

export function mapSupportTicketRow(row: typeof supportTicket.$inferSelect): SupportTicketDto {
  return {
    id: row.id,
    ticketCode: row.ticketCode,
    orderId: row.orderId,
    bookingId: row.bookingId,
    category: row.category,
    subject: row.subject,
    message: row.message,
    status: row.status,
    priority: row.priority,
    resolutionNotes: row.resolutionNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function formatZodError(issues: Array<{ path: (string | number)[]; message: string }>): string {
  const first = issues[0];
  if (!first) return "Invalid support ticket details.";
  const path = first.path.length > 0 ? `${first.path.join(".")}: ` : "";
  return `${path}${first.message}`;
}

export async function listUserSupportTickets(userId: string): Promise<SupportTicketDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(supportTicket)
    .where(eq(supportTicket.userId, userId))
    .orderBy(desc(supportTicket.createdAt));

  return rows.map(mapSupportTicketRow);
}

export async function getUserSupportTicket(
  userId: string,
  idOrCode: string
): Promise<SupportTicketDto | null> {
  if (!idOrCode?.trim()) {
    return null;
  }

  const db = getDb();
  const [row] = await db
    .select()
    .from(supportTicket)
    .where(
      and(
        eq(supportTicket.userId, userId),
        or(eq(supportTicket.id, idOrCode), eq(supportTicket.ticketCode, idOrCode.toUpperCase()))
      )
    )
    .limit(1);

  return row ? mapSupportTicketRow(row) : null;
}

export async function createSupportTicket(
  userId: string,
  userEmail: string,
  input: unknown
): Promise<SupportTicketDto> {
  const parsed = createSupportTicketSchema.safeParse(input);
  if (!parsed.success) {
    throw new SupportServiceError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const data = parsed.data;
  const db = getDb();

  let resolvedOrderId: string | null = null;
  if (data.orderId && data.orderId.length > 0) {
    const [matchedOrder] = await db
      .select({ id: order.id })
      .from(order)
      .where(
        and(
          eq(order.userId, userId),
          or(eq(order.id, data.orderId), eq(order.orderNumber, data.orderId))
        )
      )
      .limit(1);

    if (!matchedOrder) {
      throw new SupportServiceError(
        "Referenced order was not found in your account.",
        400,
        "INVALID_ORDER_REF"
      );
    }
    resolvedOrderId = matchedOrder.id;
  }

  let resolvedBookingId: string | null = null;
  if (data.bookingId && data.bookingId.length > 0) {
    const [matchedBooking] = await db
      .select({ id: ritualBooking.id })
      .from(ritualBooking)
      .where(
        and(
          eq(ritualBooking.userId, userId),
          or(eq(ritualBooking.id, data.bookingId), eq(ritualBooking.bookingCode, data.bookingId))
        )
      )
      .limit(1);

    if (!matchedBooking) {
      throw new SupportServiceError(
        "Referenced ritual booking was not found in your account.",
        400,
        "INVALID_BOOKING_REF"
      );
    }
    resolvedBookingId = matchedBooking.id;
  }

  const now = new Date();
  let insertedRow: typeof supportTicket.$inferSelect | undefined;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const ticketCode = generateSupportTicketCode(now);
    try {
      const [row] = await db
        .insert(supportTicket)
        .values({
          id: crypto.randomUUID(),
          ticketCode,
          userId,
          orderId: resolvedOrderId,
          bookingId: resolvedBookingId,
          category: data.category,
          subject: data.subject,
          message: data.message,
          status: "OPEN",
          priority: data.priority,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      insertedRow = row;
      break;
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === "23505" && attempt < 4) {
        continue;
      }
      throw err;
    }
  }

  if (!insertedRow) {
    throw new SupportServiceError("Failed to create support ticket.", 500, "INSERT_FAILED");
  }

  const dto = mapSupportTicketRow(insertedRow);

  if (userEmail?.trim()) {
    try {
      await sendEmail({
        to: userEmail.trim(),
        subject: `[${dto.ticketCode}] We received your Vidhividhan support request`,
        text: [
          `Namaste,`,
          ``,
          `Thank you for contacting Vidhividhan Seva & Support.`,
          `Your ticket reference is ${dto.ticketCode}.`,
          ``,
          `Category: ${dto.category}`,
          `Priority: ${dto.priority}`,
          `Subject: ${dto.subject}`,
          ``,
          `Our devotee care team will respond to your request shortly. You can also track replies anytime from your Vidhividhan Account -> Help & Support.`,
          ``,
          `Warm regards,`,
          `Vidhividhan Devotee Seva Desk`,
        ].join("\n"),
        idempotencyKey: `support-ticket-ack/${dto.ticketCode}`,
      });
    } catch (emailErr) {
      console.warn(
        `[SupportService] Non-fatal: failed to send acknowledgement email for ${dto.ticketCode}:`,
        emailErr
      );
    }
  }

  return dto;
}
