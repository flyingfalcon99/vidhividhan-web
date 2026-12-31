import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  astrologicalProfile,
  CONSENT_TYPES,
  familyMember,
  lifeEventReminder,
  notificationPreference,
  spiritualProfile,
  supportTicket,
  userAddress,
  userConsent,
  type ConsentType,
} from "@/db/schema/account";
import { user } from "@/db/schema/auth";
import { billingProfile } from "@/db/schema/invoicing";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";
import {
  CURRENT_PRIVACY_POLICY_VERSION,
  notificationPreferenceInputSchema,
  updateConsentInputSchema,
  type NotificationPreferenceDto,
  type SupportTicketDto,
  type UserConsentDto,
} from "./account.types";
import { generateSupportTicketCode, mapSupportTicketRow } from "./support.service";

export class PrivacyConsentError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "PrivacyConsentError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const deletionRequestInputSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please briefly state the reason for your deletion request (at least 5 characters).")
    .max(1500),
});

export interface UserConsentsOverview {
  policyVersion: string;
  latestByType: Record<ConsentType, UserConsentDto | null>;
  history: UserConsentDto[];
  lastExportRequestedAt: string | null;
  lastDeletionRequestedAt: string | null;
}

export interface PrivacyRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
  actorRole?: string;
}

export interface PersonalDataExportPayload {
  schemaVersion: string;
  policyVersion: string;
  exportedAt: string;
  account: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    phone: string | null;
    role: string;
    createdAt: string;
    updatedAt: string;
  } | null;
  spiritualProfile: Record<string, unknown> | null;
  astrologicalProfile: Record<string, unknown> | null;
  familyMembers: Array<Record<string, unknown>>;
  lifeEventReminders: Array<Record<string, unknown>>;
  addresses: Array<Record<string, unknown>>;
  billingProfiles: Array<Record<string, unknown>>;
  consents: UserConsentDto[];
  notificationPreferences: NotificationPreferenceDto;
  supportTickets: SupportTicketDto[];
}

function mapConsentRow(row: typeof userConsent.$inferSelect): UserConsentDto {
  return {
    id: row.id,
    consentType: row.consentType,
    granted: row.granted,
    policyVersion: row.policyVersion,
    grantedAt: row.grantedAt.toISOString(),
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    deletionRequestedAt: row.deletionRequestedAt ? row.deletionRequestedAt.toISOString() : null,
    exportRequestedAt: row.exportRequestedAt ? row.exportRequestedAt.toISOString() : null,
  };
}

function buildDefaultNotificationPreferences(now = new Date()): NotificationPreferenceDto {
  return {
    bookingUpdatesEmail: true,
    bookingUpdatesSms: false,
    reportReadyEmail: true,
    lifeEventRemindersEmail: true,
    lifeEventRemindersSms: false,
    festivalOccasionsEmail: true,
    promotionalEmail: false,
    updatedAt: now.toISOString(),
  };
}

function mapNotificationRow(
  row: typeof notificationPreference.$inferSelect
): NotificationPreferenceDto {
  return {
    bookingUpdatesEmail: row.bookingUpdatesEmail,
    bookingUpdatesSms: row.bookingUpdatesSms,
    reportReadyEmail: row.reportReadyEmail,
    lifeEventRemindersEmail: row.lifeEventRemindersEmail,
    lifeEventRemindersSms: row.lifeEventRemindersSms,
    festivalOccasionsEmail: row.festivalOccasionsEmail,
    promotionalEmail: row.promotionalEmail,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function formatZodError(issues: Array<{ path: (string | number)[]; message: string }>): string {
  const first = issues[0];
  if (!first) return "Invalid input payload.";
  const path = first.path.length > 0 ? `${first.path.join(".")}: ` : "";
  return `${path}${first.message}`;
}

export async function listUserConsents(userId: string): Promise<UserConsentsOverview> {
  const db = getDb();
  const rows = await db
    .select()
    .from(userConsent)
    .where(eq(userConsent.userId, userId))
    .orderBy(desc(userConsent.grantedAt));

  const history = rows.map(mapConsentRow);
  const latestByType: Record<ConsentType, UserConsentDto | null> = {
    SPIRITUAL_PROFILE: null,
    ASTROLOGICAL_PROFILE: null,
    FAMILY_PROFILES: null,
    REMINDER_COMMUNICATIONS: null,
    PRIVACY_TERMS: null,
  };

  let lastExportRequestedAt: string | null = null;
  let lastDeletionRequestedAt: string | null = null;

  for (const item of history) {
    if (!latestByType[item.consentType] && !item.exportRequestedAt && !item.deletionRequestedAt) {
      latestByType[item.consentType] = item;
    }
    if (!lastExportRequestedAt && item.exportRequestedAt) {
      lastExportRequestedAt = item.exportRequestedAt;
    }
    if (!lastDeletionRequestedAt && item.deletionRequestedAt) {
      lastDeletionRequestedAt = item.deletionRequestedAt;
    }
  }

  // Fallback: if a consent type only had a deletion/export stamped row, still surface its latest status
  for (const type of CONSENT_TYPES) {
    if (!latestByType[type]) {
      const fallback = history.find((item) => item.consentType === type) ?? null;
      latestByType[type] = fallback;
    }
  }

  return {
    policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
    latestByType,
    history,
    lastExportRequestedAt,
    lastDeletionRequestedAt,
  };
}

export async function recordUserConsent(
  userId: string,
  input: {
    consentType: ConsentType;
    granted: boolean;
    ipAddress?: string | null;
    userAgent?: string | null;
  }
): Promise<UserConsentDto> {
  const parsed = updateConsentInputSchema.safeParse({
    consentType: input.consentType,
    granted: input.granted,
  });

  if (!parsed.success) {
    throw new PrivacyConsentError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const db = getDb();
  const now = new Date();
  const [inserted] = await db
    .insert(userConsent)
    .values({
      id: crypto.randomUUID(),
      userId,
      consentType: parsed.data.consentType,
      granted: parsed.data.granted,
      policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
      grantedAt: now,
      revokedAt: parsed.data.granted ? null : now,
      ipAddress: input.ipAddress?.slice(0, 120) ?? null,
      userAgent: input.userAgent?.slice(0, 300) ?? null,
    })
    .returning();

  if (!inserted) {
    throw new PrivacyConsentError("Failed to record consent decision.", 500, "INSERT_FAILED");
  }

  return mapConsentRow(inserted);
}

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferenceDto> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(notificationPreference)
    .where(eq(notificationPreference.userId, userId))
    .limit(1);

  if (!row) {
    return buildDefaultNotificationPreferences();
  }

  return mapNotificationRow(row);
}

export async function updateNotificationPreferences(
  userId: string,
  input: unknown
): Promise<NotificationPreferenceDto> {
  const parsed = notificationPreferenceInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new PrivacyConsentError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const db = getDb();
  const existing = await getNotificationPreferences(userId);
  const now = new Date();

  const nextValues = {
    bookingUpdatesEmail: parsed.data.bookingUpdatesEmail ?? existing.bookingUpdatesEmail,
    bookingUpdatesSms: parsed.data.bookingUpdatesSms ?? existing.bookingUpdatesSms,
    reportReadyEmail: parsed.data.reportReadyEmail ?? existing.reportReadyEmail,
    lifeEventRemindersEmail:
      parsed.data.lifeEventRemindersEmail ?? existing.lifeEventRemindersEmail,
    lifeEventRemindersSms: parsed.data.lifeEventRemindersSms ?? existing.lifeEventRemindersSms,
    festivalOccasionsEmail: parsed.data.festivalOccasionsEmail ?? existing.festivalOccasionsEmail,
    promotionalEmail: parsed.data.promotionalEmail ?? existing.promotionalEmail,
    updatedAt: now,
  };

  const [upserted] = await db
    .insert(notificationPreference)
    .values({
      userId,
      ...nextValues,
    })
    .onConflictDoUpdate({
      target: notificationPreference.userId,
      set: nextValues,
    })
    .returning();

  if (!upserted) {
    throw new PrivacyConsentError(
      "Failed to update notification preferences.",
      500,
      "UPSERT_FAILED"
    );
  }

  return mapNotificationRow(upserted);
}

export async function generatePersonalDataExport(
  userId: string,
  meta?: PrivacyRequestMeta
): Promise<PersonalDataExportPayload> {
  const db = getDb();
  const now = new Date();

  const [
    accountRows,
    spiritualRows,
    astroRows,
    familyRows,
    reminderRows,
    addressRows,
    billingRows,
    consentRows,
    notifRows,
    ticketRows,
  ] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1),
    db.select().from(spiritualProfile).where(eq(spiritualProfile.userId, userId)).limit(1),
    db.select().from(astrologicalProfile).where(eq(astrologicalProfile.userId, userId)).limit(1),
    db
      .select()
      .from(familyMember)
      .where(eq(familyMember.userId, userId))
      .orderBy(desc(familyMember.createdAt)),
    db
      .select()
      .from(lifeEventReminder)
      .where(eq(lifeEventReminder.userId, userId))
      .orderBy(desc(lifeEventReminder.createdAt)),
    db
      .select()
      .from(userAddress)
      .where(eq(userAddress.userId, userId))
      .orderBy(desc(userAddress.createdAt)),
    db
      .select()
      .from(billingProfile)
      .where(eq(billingProfile.userId, userId))
      .orderBy(desc(billingProfile.createdAt)),
    db
      .select()
      .from(userConsent)
      .where(eq(userConsent.userId, userId))
      .orderBy(desc(userConsent.grantedAt)),
    db
      .select()
      .from(notificationPreference)
      .where(eq(notificationPreference.userId, userId))
      .limit(1),
    db
      .select()
      .from(supportTicket)
      .where(eq(supportTicket.userId, userId))
      .orderBy(desc(supportTicket.createdAt)),
  ]);

  // Record immutable export request stamp in commerce.user_consent
  const [exportStampRow] = await db
    .insert(userConsent)
    .values({
      id: crypto.randomUUID(),
      userId,
      consentType: "PRIVACY_TERMS",
      granted: true,
      policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
      grantedAt: now,
      revokedAt: null,
      ipAddress: meta?.ipAddress?.slice(0, 120) ?? null,
      userAgent: meta?.userAgent?.slice(0, 300) ?? null,
      exportRequestedAt: now,
    })
    .returning();

  await recordAdminAuditLog({
    actorId: userId,
    actorRole: meta?.actorRole ?? "customer",
    action: "PRIVACY_DATA_EXPORTED",
    entityType: "user",
    entityId: userId,
    diff: {
      policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
      exportedAt: now.toISOString(),
      counts: {
        familyMembers: familyRows.length,
        lifeEventReminders: reminderRows.length,
        addresses: addressRows.length,
        billingProfiles: billingRows.length,
        consents: consentRows.length + (exportStampRow ? 1 : 0),
        supportTickets: ticketRows.length,
      },
    },
    ipAddress: meta?.ipAddress ?? null,
  });

  const accountRow = accountRows[0] ?? null;
  const spiritualRow = spiritualRows[0] ?? null;
  const astroRow = astroRows[0] ?? null;
  const notifRow = notifRows[0] ?? null;
  const allConsents = exportStampRow ? [exportStampRow, ...consentRows] : consentRows;

  return {
    schemaVersion: "1.0",
    policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
    exportedAt: now.toISOString(),
    account: accountRow
      ? {
          id: accountRow.id,
          name: accountRow.name,
          email: accountRow.email,
          emailVerified: accountRow.emailVerified,
          phone: accountRow.phone,
          role: accountRow.role,
          createdAt: accountRow.createdAt.toISOString(),
          updatedAt: accountRow.updatedAt.toISOString(),
        }
      : null,
    spiritualProfile: spiritualRow
      ? {
          id: spiritualRow.id,
          gotra: spiritualRow.gotra,
          kuldevta: spiritualRow.kuldevta,
          ishtaDevta: spiritualRow.ishtaDevta,
          tradition: spiritualRow.tradition,
          preferredLanguage: spiritualRow.preferredLanguage,
          sankalpNotes: spiritualRow.sankalpNotes,
          consentRecordedAt: spiritualRow.consentRecordedAt?.toISOString() ?? null,
          createdAt: spiritualRow.createdAt.toISOString(),
          updatedAt: spiritualRow.updatedAt.toISOString(),
        }
      : null,
    astrologicalProfile: astroRow
      ? {
          id: astroRow.id,
          dob: astroRow.dob,
          tob: astroRow.tob,
          pob: astroRow.pob,
          timezone: astroRow.timezone,
          latitude: astroRow.latitude !== null ? Number(astroRow.latitude) : null,
          longitude: astroRow.longitude !== null ? Number(astroRow.longitude) : null,
          chartStyle: astroRow.chartStyle,
          rashi: astroRow.rashi,
          nakshatra: astroRow.nakshatra,
          consentRecordedAt: astroRow.consentRecordedAt?.toISOString() ?? null,
          createdAt: astroRow.createdAt.toISOString(),
          updatedAt: astroRow.updatedAt.toISOString(),
        }
      : null,
    familyMembers: familyRows.map((row) => ({
      id: row.id,
      fullName: row.fullName,
      relation: row.relation,
      gotra: row.gotra,
      nakshatra: row.nakshatra,
      rashi: row.rashi,
      dob: row.dob,
      tob: row.tob,
      pob: row.pob,
      includeInSankalp: row.includeInSankalp,
      notes: row.notes,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    lifeEventReminders: reminderRows.map((row) => ({
      id: row.id,
      familyMemberId: row.familyMemberId,
      eventType: row.eventType,
      title: row.title,
      gregorianDate: row.gregorianDate,
      lunarTithi: row.lunarTithi,
      notifyDaysBefore: row.notifyDaysBefore,
      channelEmail: row.channelEmail,
      channelSms: row.channelSms,
      active: row.active,
      lastNotifiedAt: row.lastNotifiedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    addresses: addressRows.map((row) => ({
      id: row.id,
      label: row.label,
      addressPurpose: row.addressPurpose,
      fullName: row.fullName,
      phone: row.phone,
      line1: row.line1,
      line2: row.line2,
      city: row.city,
      stateCode: row.stateCode,
      postalCode: row.postalCode,
      countryCode: row.countryCode,
      isDefaultShipping: row.isDefaultShipping,
      isDefaultPrasadam: row.isDefaultPrasadam,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    billingProfiles: billingRows.map((row) => ({
      id: row.id,
      label: row.label,
      gstin: row.gstin,
      legalName: row.legalName,
      registeredAddress: row.registeredAddress,
      stateCode: row.stateCode,
      countryCode: row.countryCode,
      isDefault: row.isDefault,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    consents: allConsents.map(mapConsentRow),
    notificationPreferences: notifRow
      ? mapNotificationRow(notifRow)
      : buildDefaultNotificationPreferences(now),
    supportTickets: ticketRows.map(mapSupportTicketRow),
  };
}

export async function submitDeletionRequest(
  userId: string,
  reason: string,
  meta?: PrivacyRequestMeta
): Promise<{ deletionRequestedAt: string; ticket: SupportTicketDto }> {
  const parsed = deletionRequestInputSchema.safeParse({ reason });
  if (!parsed.success) {
    throw new PrivacyConsentError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const db = getDb();
  const now = new Date();
  const cleanReason = parsed.data.reason;

  const ticketRow = await db.transaction(async (tx) => {
    await tx.insert(userConsent).values({
      id: crypto.randomUUID(),
      userId,
      consentType: "PRIVACY_TERMS",
      granted: false,
      policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
      grantedAt: now,
      revokedAt: now,
      deletionRequestedAt: now,
      ipAddress: meta?.ipAddress?.slice(0, 120) ?? null,
      userAgent: meta?.userAgent?.slice(0, 300) ?? null,
    });

    let createdTicket: typeof supportTicket.$inferSelect | undefined;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const ticketCode = generateSupportTicketCode(now);
      try {
        const [row] = await tx
          .insert(supportTicket)
          .values({
            id: crypto.randomUUID(),
            ticketCode,
            userId,
            category: "ACCOUNT",
            subject: "Account / Profile Data Deletion Request",
            message: [
              `Devotee submitted an Account / Profile Data Deletion Request under Privacy Policy ${CURRENT_PRIVACY_POLICY_VERSION}.`,
              `Requested at: ${now.toISOString()}`,
              ``,
              `Reason provided:`,
              cleanReason,
              ``,
              `Note: Statutory GST tax invoices and fulfilled order ledgers must be retained as required by Indian law; all personal spiritual, astrological, family, reminder, and saved address records should be purged upon verification.`,
            ].join("\n"),
            status: "OPEN",
            priority: "HIGH",
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        createdTicket = row;
        break;
      } catch (err) {
        const code = (err as { code?: string } | null)?.code;
        if (code === "23505" && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    return createdTicket;
  });

  if (!ticketRow) {
    throw new PrivacyConsentError(
      "Unable to log your deletion request right now.",
      500,
      "INSERT_FAILED"
    );
  }

  const ticketDto = mapSupportTicketRow(ticketRow);

  await recordAdminAuditLog({
    actorId: userId,
    actorRole: meta?.actorRole ?? "customer",
    action: "PRIVACY_DELETION_REQUESTED",
    entityType: "user",
    entityId: userId,
    diff: {
      policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
      deletionRequestedAt: now.toISOString(),
      ticketId: ticketDto.id,
      ticketCode: ticketDto.ticketCode,
      reason: cleanReason,
    },
    ipAddress: meta?.ipAddress ?? null,
  });

  return {
    deletionRequestedAt: now.toISOString(),
    ticket: ticketDto,
  };
}
