import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { familyMember, lifeEventReminder } from "@/db/schema/account";
import { lifeEventReminderInputSchema, type LifeEventReminderDto } from "./account.types";

export class ReminderError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "REMINDER_ERROR") {
    super(message);
    this.name = "ReminderError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function cleanNullableText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toLifeEventReminderDto(row: typeof lifeEventReminder.$inferSelect): LifeEventReminderDto {
  return {
    id: row.id,
    familyMemberId: row.familyMemberId ?? null,
    eventType: row.eventType,
    title: row.title,
    gregorianDate: row.gregorianDate ?? null,
    lunarTithi: row.lunarTithi ?? null,
    notifyDaysBefore: row.notifyDaysBefore,
    channelEmail: row.channelEmail,
    channelSms: row.channelSms,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
  };
}

async function assertOwnedFamilyMember(userId: string, familyMemberId: string): Promise<void> {
  const db = getDb();
  const [found] = await db
    .select({ id: familyMember.id })
    .from(familyMember)
    .where(and(eq(familyMember.id, familyMemberId), eq(familyMember.userId, userId)))
    .limit(1);

  if (!found) {
    throw new ReminderError(
      "Referenced family member does not belong to your account.",
      404,
      "FAMILY_MEMBER_NOT_FOUND"
    );
  }
}

export async function listLifeEventReminders(userId: string): Promise<LifeEventReminderDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(lifeEventReminder)
    .where(eq(lifeEventReminder.userId, userId))
    .orderBy(desc(lifeEventReminder.createdAt));

  return rows.map(toLifeEventReminderDto);
}

export async function createLifeEventReminder(
  userId: string,
  rawInput: unknown
): Promise<LifeEventReminderDto> {
  const parsed = lifeEventReminderInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new ReminderError(
      firstIssue?.message || "Invalid life event reminder details.",
      400,
      "INVALID_REMINDER_INPUT"
    );
  }

  const input = parsed.data;
  const linkedMemberId = cleanNullableText(input.familyMemberId);
  if (linkedMemberId) {
    await assertOwnedFamilyMember(userId, linkedMemberId);
  }

  const db = getDb();
  const now = new Date();

  const [created] = await db
    .insert(lifeEventReminder)
    .values({
      id: `rem_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      userId,
      familyMemberId: linkedMemberId,
      eventType: input.eventType,
      title: input.title,
      gregorianDate: cleanNullableText(input.gregorianDate),
      lunarTithi: cleanNullableText(input.lunarTithi),
      notifyDaysBefore: input.notifyDaysBefore,
      channelEmail: input.channelEmail,
      channelSms: input.channelSms,
      active: input.active,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!created) {
    throw new ReminderError("Failed to create reminder.", 500, "REMINDER_CREATE_FAILED");
  }

  return toLifeEventReminderDto(created);
}

const updateLifeEventReminderSchema = lifeEventReminderInputSchema.partial();

export async function updateLifeEventReminder(
  userId: string,
  id: string,
  rawInput: unknown
): Promise<LifeEventReminderDto> {
  const normalizedId = id.trim();
  if (!normalizedId) {
    throw new ReminderError("Reminder ID is required.", 400, "INVALID_REMINDER_ID");
  }

  const parsed = updateLifeEventReminderSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new ReminderError(
      firstIssue?.message || "Invalid reminder update.",
      400,
      "INVALID_REMINDER_INPUT"
    );
  }

  const input = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select()
    .from(lifeEventReminder)
    .where(and(eq(lifeEventReminder.id, normalizedId), eq(lifeEventReminder.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new ReminderError("Reminder not found.", 404, "REMINDER_NOT_FOUND");
  }

  let nextFamilyMemberId: string | null | undefined;
  if (input.familyMemberId !== undefined) {
    const cleaned = cleanNullableText(input.familyMemberId);
    if (cleaned) {
      await assertOwnedFamilyMember(userId, cleaned);
    }
    nextFamilyMemberId = cleaned;
  }

  const [updated] = await db
    .update(lifeEventReminder)
    .set({
      ...(nextFamilyMemberId !== undefined ? { familyMemberId: nextFamilyMemberId } : {}),
      ...(input.eventType !== undefined ? { eventType: input.eventType } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.gregorianDate !== undefined
        ? { gregorianDate: cleanNullableText(input.gregorianDate) }
        : {}),
      ...(input.lunarTithi !== undefined
        ? { lunarTithi: cleanNullableText(input.lunarTithi) }
        : {}),
      ...(input.notifyDaysBefore !== undefined ? { notifyDaysBefore: input.notifyDaysBefore } : {}),
      ...(input.channelEmail !== undefined ? { channelEmail: input.channelEmail } : {}),
      ...(input.channelSms !== undefined ? { channelSms: input.channelSms } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(lifeEventReminder.id, normalizedId), eq(lifeEventReminder.userId, userId)))
    .returning();

  if (!updated) {
    throw new ReminderError("Failed to update reminder.", 500, "REMINDER_UPDATE_FAILED");
  }

  return toLifeEventReminderDto(updated);
}

export async function deleteLifeEventReminder(
  userId: string,
  id: string
): Promise<{ deleted: true; id: string }> {
  const normalizedId = id.trim();
  if (!normalizedId) {
    throw new ReminderError("Reminder ID is required.", 400, "INVALID_REMINDER_ID");
  }

  const db = getDb();
  const [deleted] = await db
    .delete(lifeEventReminder)
    .where(and(eq(lifeEventReminder.id, normalizedId), eq(lifeEventReminder.userId, userId)))
    .returning({ id: lifeEventReminder.id });

  if (!deleted) {
    throw new ReminderError("Reminder not found.", 404, "REMINDER_NOT_FOUND");
  }

  return { deleted: true, id: deleted.id };
}
