import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { getDb } from "@/db";
import { user } from "@/db/schema/auth";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_STATUSES,
  supportTicket,
  type SupportCategory,
  type SupportPriority,
  type SupportStatus,
} from "@/db/schema/account";
import { order } from "@/db/schema/commerce";
import { ritualBooking } from "@/db/schema/booking";
import { adminSupportUpdateSchema } from "@/modules/admin/admin.types";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";

const VALID_SUPPORT_STATUS_SET = new Set<string>(SUPPORT_STATUSES);
const VALID_SUPPORT_CATEGORY_SET = new Set<string>(SUPPORT_CATEGORIES);

export class AdminSupportError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "ADMIN_SUPPORT_ERROR") {
    super(message);
    this.name = "AdminSupportError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface AdminSupportActor {
  userId: string;
  role: string;
  ipAddress?: string | null;
}

export interface AdminSupportTicketDto {
  id: string;
  ticketCode: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string | null;
  orderId: string | null;
  orderNumber: string | null;
  bookingId: string | null;
  bookingCode: string | null;
  category: SupportCategory;
  subject: string;
  message: string;
  status: SupportStatus;
  priority: SupportPriority;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  resolutionNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListAdminSupportTicketsParams {
  status?: SupportStatus | "ALL" | string;
  category?: SupportCategory | "ALL" | string;
  search?: string;
  limit?: number;
}

/**
 * Lists customer support tickets and Tirth Yatra enquiries joined with
 * devotee name/email, linked order/booking references, and assigned staff.
 */
export async function listAdminSupportTickets(
  params: ListAdminSupportTicketsParams = {}
): Promise<AdminSupportTicketDto[]> {
  const db = getDb();
  const limit = Math.min(200, Math.max(1, Math.floor(params.limit ?? 100)));
  const conditions = [];

  if (params.status && params.status !== "ALL" && VALID_SUPPORT_STATUS_SET.has(params.status)) {
    conditions.push(eq(supportTicket.status, params.status as SupportStatus));
  }

  if (
    params.category &&
    params.category !== "ALL" &&
    VALID_SUPPORT_CATEGORY_SET.has(params.category)
  ) {
    conditions.push(eq(supportTicket.category, params.category as SupportCategory));
  }

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch}%`;
    conditions.push(
      or(
        ilike(supportTicket.ticketCode, pattern),
        ilike(supportTicket.subject, pattern),
        ilike(supportTicket.message, pattern),
        ilike(user.name, pattern),
        ilike(user.email, pattern)
      )
    );
  }

  const rows = await db
    .select({
      ticket: supportTicket,
      userName: user.name,
      userEmail: user.email,
      userPhone: user.phone,
      orderNumber: order.orderNumber,
      bookingCode: ritualBooking.bookingCode,
    })
    .from(supportTicket)
    .innerJoin(user, eq(supportTicket.userId, user.id))
    .leftJoin(order, eq(supportTicket.orderId, order.id))
    .leftJoin(ritualBooking, eq(supportTicket.bookingId, ritualBooking.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(supportTicket.createdAt))
    .limit(limit);

  if (rows.length === 0) {
    return [];
  }

  const staffIds = Array.from(
    new Set(
      rows
        .map((r) => r.ticket.assignedStaffId)
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const staffNameById = new Map<string, string>();
  if (staffIds.length > 0) {
    const staffRows = await db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(inArray(user.id, staffIds));

    for (const staff of staffRows) {
      staffNameById.set(staff.id, staff.name);
    }
  }

  return rows.map((row) => ({
    id: row.ticket.id,
    ticketCode: row.ticket.ticketCode,
    userId: row.ticket.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    userPhone: row.userPhone ?? null,
    orderId: row.ticket.orderId ?? null,
    orderNumber: row.orderNumber ?? null,
    bookingId: row.ticket.bookingId ?? null,
    bookingCode: row.bookingCode ?? null,
    category: row.ticket.category,
    subject: row.ticket.subject,
    message: row.ticket.message,
    status: row.ticket.status,
    priority: row.ticket.priority,
    assignedStaffId: row.ticket.assignedStaffId ?? null,
    assignedStaffName: row.ticket.assignedStaffId
      ? (staffNameById.get(row.ticket.assignedStaffId) ?? null)
      : null,
    resolutionNotes: row.ticket.resolutionNotes ?? null,
    createdAt: row.ticket.createdAt.toISOString(),
    updatedAt: row.ticket.updatedAt.toISOString(),
  }));
}

/**
 * Updates a support ticket's status, priority, assigned staff member, and resolution notes,
 * recording an immutable admin audit log entry.
 */
export async function updateAdminSupportTicket(
  actor: AdminSupportActor,
  id: string,
  input: unknown
): Promise<AdminSupportTicketDto> {
  if (!id?.trim()) {
    throw new AdminSupportError("Ticket ID is required.", 400, "INVALID_TICKET_ID");
  }

  const parsed = adminSupportUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new AdminSupportError(
      parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "),
      400,
      "VALIDATION_ERROR"
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [existing] = await db.select().from(supportTicket).where(eq(supportTicket.id, id)).limit(1);

  if (!existing) {
    throw new AdminSupportError("Support ticket not found.", 404, "TICKET_NOT_FOUND");
  }

  let nextAssignedStaffId = existing.assignedStaffId;
  if (data.assignedStaffId !== undefined) {
    const trimmedStaffId = data.assignedStaffId?.trim() || null;
    if (trimmedStaffId) {
      const [staffExists] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, trimmedStaffId))
        .limit(1);
      if (!staffExists) {
        throw new AdminSupportError("Assigned staff user not found.", 400, "INVALID_STAFF_ID");
      }
    }
    nextAssignedStaffId = trimmedStaffId;
  }

  const nextStatus = data.status ?? existing.status;
  const nextPriority = data.priority ?? existing.priority;
  const nextResolutionNotes =
    data.resolutionNotes !== undefined
      ? data.resolutionNotes?.trim() || null
      : existing.resolutionNotes;
  const now = new Date();

  await db
    .update(supportTicket)
    .set({
      status: nextStatus,
      priority: nextPriority,
      assignedStaffId: nextAssignedStaffId,
      resolutionNotes: nextResolutionNotes,
      updatedAt: now,
    })
    .where(eq(supportTicket.id, id));

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "SUPPORT_TICKET_UPDATED",
    entityType: "support_ticket",
    entityId: existing.id,
    diff: {
      ticketCode: existing.ticketCode,
      category: existing.category,
      previous: {
        status: existing.status,
        priority: existing.priority,
        assignedStaffId: existing.assignedStaffId,
        resolutionNotes: existing.resolutionNotes,
      },
      next: {
        status: nextStatus,
        priority: nextPriority,
        assignedStaffId: nextAssignedStaffId,
        resolutionNotes: nextResolutionNotes,
      },
    },
    ipAddress: actor.ipAddress ?? null,
  });

  const [enriched] = await db
    .select({
      ticket: supportTicket,
      userName: user.name,
      userEmail: user.email,
      userPhone: user.phone,
      orderNumber: order.orderNumber,
      bookingCode: ritualBooking.bookingCode,
    })
    .from(supportTicket)
    .innerJoin(user, eq(supportTicket.userId, user.id))
    .leftJoin(order, eq(supportTicket.orderId, order.id))
    .leftJoin(ritualBooking, eq(supportTicket.bookingId, ritualBooking.id))
    .where(eq(supportTicket.id, id))
    .limit(1);

  if (!enriched) {
    throw new AdminSupportError("Failed to reload updated ticket.", 500, "RELOAD_FAILED");
  }

  let assignedStaffName: string | null = null;
  if (enriched.ticket.assignedStaffId) {
    const [staff] = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, enriched.ticket.assignedStaffId))
      .limit(1);
    assignedStaffName = staff?.name ?? null;
  }

  return {
    id: enriched.ticket.id,
    ticketCode: enriched.ticket.ticketCode,
    userId: enriched.ticket.userId,
    userName: enriched.userName,
    userEmail: enriched.userEmail,
    userPhone: enriched.userPhone ?? null,
    orderId: enriched.ticket.orderId ?? null,
    orderNumber: enriched.orderNumber ?? null,
    bookingId: enriched.ticket.bookingId ?? null,
    bookingCode: enriched.bookingCode ?? null,
    category: enriched.ticket.category,
    subject: enriched.ticket.subject,
    message: enriched.ticket.message,
    status: enriched.ticket.status,
    priority: enriched.ticket.priority,
    assignedStaffId: enriched.ticket.assignedStaffId ?? null,
    assignedStaffName,
    resolutionNotes: enriched.ticket.resolutionNotes ?? null,
    createdAt: enriched.ticket.createdAt.toISOString(),
    updatedAt: enriched.ticket.updatedAt.toISOString(),
  };
}
