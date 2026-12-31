import crypto from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { user } from "@/db/schema/auth";
import {
  astrologicalProfile,
  familyMember,
  spiritualProfile,
  userConsent,
  type ConsentType,
} from "@/db/schema/account";
import {
  sankalpProfile,
  type BirthDetailsSnapshot,
  type SankalpFamilyMemberEntry,
} from "@/db/schema/booking";
import {
  CURRENT_PRIVACY_POLICY_VERSION,
  astrologicalProfileInputSchema,
  familyMemberInputSchema,
  spiritualProfileInputSchema,
  type AstrologicalProfileDto,
  type FamilyMemberDto,
  type SpiritualProfileDto,
} from "./account.types";

export class AccountProfileError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "ACCOUNT_PROFILE_ERROR") {
    super(message);
    this.name = "AccountProfileError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ConsentAuditMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Pure compliance guard enforcing explicit opt-in consent before saving sensitive
 * spiritual, astrological, or family data.
 */
export function assertExplicitConsent(consentGranted: boolean, contextLabel: string): void {
  if (consentGranted !== true) {
    throw new AccountProfileError(
      `Explicit consent is required to store your ${contextLabel} information.`,
      400,
      "CONSENT_REQUIRED"
    );
  }
}

function cleanNullableText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toSpiritualProfileDto(row: typeof spiritualProfile.$inferSelect): SpiritualProfileDto {
  return {
    id: row.id,
    gotra: row.gotra ?? null,
    kuldevta: row.kuldevta ?? null,
    ishtaDevta: row.ishtaDevta ?? null,
    tradition: row.tradition ?? null,
    preferredLanguage: row.preferredLanguage,
    sankalpNotes: row.sankalpNotes ?? null,
    consentRecordedAt: row.consentRecordedAt ? row.consentRecordedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseNumericCoordinate(value: string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toAstrologicalProfileDto(
  row: typeof astrologicalProfile.$inferSelect
): AstrologicalProfileDto {
  return {
    id: row.id,
    dob: row.dob ?? null,
    tob: row.tob ?? null,
    pob: row.pob ?? null,
    timezone: row.timezone,
    latitude: parseNumericCoordinate(row.latitude),
    longitude: parseNumericCoordinate(row.longitude),
    chartStyle: row.chartStyle,
    rashi: row.rashi ?? null,
    nakshatra: row.nakshatra ?? null,
    consentRecordedAt: row.consentRecordedAt ? row.consentRecordedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toFamilyMemberDto(row: typeof familyMember.$inferSelect): FamilyMemberDto {
  return {
    id: row.id,
    fullName: row.fullName,
    relation: row.relation,
    gotra: row.gotra ?? null,
    nakshatra: row.nakshatra ?? null,
    rashi: row.rashi ?? null,
    dob: row.dob ?? null,
    tob: row.tob ?? null,
    pob: row.pob ?? null,
    includeInSankalp: row.includeInSankalp,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function recordConsentAudit(
  userId: string,
  consentType: ConsentType,
  now: Date,
  meta?: ConsentAuditMeta
): Promise<void> {
  const db = getDb();
  await db.insert(userConsent).values({
    id: `cns_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
    userId,
    consentType,
    granted: true,
    policyVersion: CURRENT_PRIVACY_POLICY_VERSION,
    grantedAt: now,
    revokedAt: null,
    ipAddress: meta?.ipAddress ?? null,
    userAgent: meta?.userAgent ?? null,
  });
}

/**
 * Syncs the user's default `commerce.sankalp_profile` row from their Spiritual Profile,
 * Astrological Profile, and Sankalp-included Family Members so 1-click checkout hydration works.
 */
async function syncDefaultSankalpProfile(
  userId: string,
  options?: { createIfMissing?: boolean }
): Promise<void> {
  const db = getDb();

  const [userRows, spiritualRows, astroRows, familyRows, existingSankalps] = await Promise.all([
    db.select({ name: user.name }).from(user).where(eq(user.id, userId)).limit(1),
    db.select().from(spiritualProfile).where(eq(spiritualProfile.userId, userId)).limit(1),
    db.select().from(astrologicalProfile).where(eq(astrologicalProfile.userId, userId)).limit(1),
    db
      .select()
      .from(familyMember)
      .where(and(eq(familyMember.userId, userId), eq(familyMember.includeInSankalp, true)))
      .orderBy(asc(familyMember.createdAt)),
    db.select().from(sankalpProfile).where(eq(sankalpProfile.userId, userId)),
  ]);

  const defaultExisting = existingSankalps.find((p) => p.isDefault) ?? existingSankalps[0] ?? null;

  if (!defaultExisting && !options?.createIfMissing) {
    return;
  }

  const sp = spiritualRows[0] ?? null;
  const ap = astroRows[0] ?? null;

  const devoteeName = userRows[0]?.name?.trim() || defaultExisting?.devoteeName || "Devotee";
  const gotra = sp?.gotra?.trim() || defaultExisting?.gotra || "Kashyap";

  const familyEntries: SankalpFamilyMemberEntry[] = familyRows.map((member) => ({
    name: member.fullName,
    relation: member.relation,
    ...(member.gotra ? { gotra: member.gotra } : {}),
    ...(member.nakshatra ? { nakshatra: member.nakshatra } : {}),
  }));

  let birthDetails: BirthDetailsSnapshot | null = defaultExisting?.birthDetails ?? null;
  if (ap?.dob && ap.tob && ap.pob) {
    const lat = parseNumericCoordinate(ap.latitude);
    const lng = parseNumericCoordinate(ap.longitude);
    birthDetails = {
      dob: ap.dob,
      tob: ap.tob,
      pob: ap.pob,
      timezone: ap.timezone,
      ...(lat !== null ? { latitude: lat } : {}),
      ...(lng !== null ? { longitude: lng } : {}),
    };
  }

  const now = new Date();

  if (defaultExisting) {
    await db
      .update(sankalpProfile)
      .set({
        devoteeName,
        gotra,
        nakshatra: ap?.nakshatra ?? defaultExisting.nakshatra,
        rashi: ap?.rashi ?? defaultExisting.rashi,
        familyMembers: familyEntries,
        birthDetails,
        isDefault: true,
        updatedAt: now,
      })
      .where(eq(sankalpProfile.id, defaultExisting.id));
  } else {
    await db.insert(sankalpProfile).values({
      id: `skp_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      userId,
      label: "Family Primary",
      devoteeName,
      gotra,
      nakshatra: ap?.nakshatra ?? null,
      rashi: ap?.rashi ?? null,
      familyMembers: familyEntries,
      birthDetails,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    });
  }
}

export async function getSpiritualProfile(userId: string): Promise<SpiritualProfileDto | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(spiritualProfile)
    .where(eq(spiritualProfile.userId, userId))
    .limit(1);

  return row ? toSpiritualProfileDto(row) : null;
}

export async function upsertSpiritualProfile(
  userId: string,
  rawInput: unknown,
  meta?: ConsentAuditMeta
): Promise<SpiritualProfileDto> {
  const parsed = spiritualProfileInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AccountProfileError(
      firstIssue?.message || "Invalid spiritual profile details.",
      400,
      "INVALID_SPIRITUAL_PROFILE"
    );
  }

  const input = parsed.data;
  assertExplicitConsent(input.consentGranted, "Spiritual Profile");

  const db = getDb();
  const now = new Date();
  const gotra = cleanNullableText(input.gotra);
  const kuldevta = cleanNullableText(input.kuldevta);
  const ishtaDevta = cleanNullableText(input.ishtaDevta);
  const tradition = cleanNullableText(input.tradition);
  const sankalpNotes = cleanNullableText(input.sankalpNotes);

  const [saved] = await db
    .insert(spiritualProfile)
    .values({
      id: `sp_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      userId,
      gotra,
      kuldevta,
      ishtaDevta,
      tradition,
      preferredLanguage: input.preferredLanguage,
      sankalpNotes,
      consentRecordedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: spiritualProfile.userId,
      set: {
        gotra,
        kuldevta,
        ishtaDevta,
        tradition,
        preferredLanguage: input.preferredLanguage,
        sankalpNotes,
        consentRecordedAt: now,
        updatedAt: now,
      },
    })
    .returning();

  if (!saved) {
    throw new AccountProfileError(
      "Failed to save spiritual profile.",
      500,
      "SPIRITUAL_PROFILE_SAVE_FAILED"
    );
  }

  await recordConsentAudit(userId, "SPIRITUAL_PROFILE", now, meta);
  await syncDefaultSankalpProfile(userId, { createIfMissing: true });

  return toSpiritualProfileDto(saved);
}

export async function getAstrologicalProfile(
  userId: string
): Promise<AstrologicalProfileDto | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(astrologicalProfile)
    .where(eq(astrologicalProfile.userId, userId))
    .limit(1);

  return row ? toAstrologicalProfileDto(row) : null;
}

export async function upsertAstrologicalProfile(
  userId: string,
  rawInput: unknown,
  meta?: ConsentAuditMeta
): Promise<AstrologicalProfileDto> {
  const parsed = astrologicalProfileInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AccountProfileError(
      firstIssue?.message || "Invalid astrological profile details.",
      400,
      "INVALID_ASTROLOGICAL_PROFILE"
    );
  }

  const input = parsed.data;
  assertExplicitConsent(input.consentGranted, "Astrological Profile");

  const db = getDb();
  const now = new Date();
  const dob = cleanNullableText(input.dob);
  const tob = cleanNullableText(input.tob);
  const pob = cleanNullableText(input.pob);
  const rashi = cleanNullableText(input.rashi);
  const nakshatra = cleanNullableText(input.nakshatra);
  const latitude =
    typeof input.latitude === "number" && Number.isFinite(input.latitude)
      ? input.latitude.toFixed(6)
      : null;
  const longitude =
    typeof input.longitude === "number" && Number.isFinite(input.longitude)
      ? input.longitude.toFixed(6)
      : null;

  const [saved] = await db
    .insert(astrologicalProfile)
    .values({
      id: `ap_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      userId,
      dob,
      tob,
      pob,
      timezone: input.timezone,
      latitude,
      longitude,
      chartStyle: input.chartStyle,
      rashi,
      nakshatra,
      consentRecordedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: astrologicalProfile.userId,
      set: {
        dob,
        tob,
        pob,
        timezone: input.timezone,
        latitude,
        longitude,
        chartStyle: input.chartStyle,
        rashi,
        nakshatra,
        consentRecordedAt: now,
        updatedAt: now,
      },
    })
    .returning();

  if (!saved) {
    throw new AccountProfileError(
      "Failed to save astrological profile.",
      500,
      "ASTROLOGICAL_PROFILE_SAVE_FAILED"
    );
  }

  await recordConsentAudit(userId, "ASTROLOGICAL_PROFILE", now, meta);
  await syncDefaultSankalpProfile(userId, { createIfMissing: false });

  return toAstrologicalProfileDto(saved);
}

export async function listFamilyMembers(userId: string): Promise<FamilyMemberDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(familyMember)
    .where(eq(familyMember.userId, userId))
    .orderBy(asc(familyMember.createdAt));

  return rows.map(toFamilyMemberDto);
}

export async function createFamilyMember(
  userId: string,
  rawInput: unknown,
  meta?: ConsentAuditMeta
): Promise<FamilyMemberDto> {
  const parsed = familyMemberInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AccountProfileError(
      firstIssue?.message || "Invalid family member details.",
      400,
      "INVALID_FAMILY_MEMBER"
    );
  }

  const input = parsed.data;
  assertExplicitConsent(input.consentGranted, "Family Profiles");

  const db = getDb();
  const now = new Date();

  const [created] = await db
    .insert(familyMember)
    .values({
      id: `fam_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`,
      userId,
      fullName: input.fullName,
      relation: input.relation,
      gotra: cleanNullableText(input.gotra),
      nakshatra: cleanNullableText(input.nakshatra),
      rashi: cleanNullableText(input.rashi),
      dob: cleanNullableText(input.dob),
      tob: cleanNullableText(input.tob),
      pob: cleanNullableText(input.pob),
      includeInSankalp: input.includeInSankalp,
      notes: cleanNullableText(input.notes),
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!created) {
    throw new AccountProfileError(
      "Failed to create family member.",
      500,
      "FAMILY_MEMBER_CREATE_FAILED"
    );
  }

  await recordConsentAudit(userId, "FAMILY_PROFILES", now, meta);
  await syncDefaultSankalpProfile(userId, { createIfMissing: false });

  return toFamilyMemberDto(created);
}

const updateFamilyMemberSchema = familyMemberInputSchema.partial();

export async function updateFamilyMember(
  userId: string,
  id: string,
  rawInput: unknown
): Promise<FamilyMemberDto> {
  const normalizedId = id.trim();
  if (!normalizedId) {
    throw new AccountProfileError("Family member ID is required.", 400, "INVALID_FAMILY_MEMBER_ID");
  }

  const parsed = updateFamilyMemberSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AccountProfileError(
      firstIssue?.message || "Invalid family member update.",
      400,
      "INVALID_FAMILY_MEMBER"
    );
  }

  const input = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select()
    .from(familyMember)
    .where(and(eq(familyMember.id, normalizedId), eq(familyMember.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new AccountProfileError("Family member not found.", 404, "FAMILY_MEMBER_NOT_FOUND");
  }

  const [updated] = await db
    .update(familyMember)
    .set({
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.relation !== undefined ? { relation: input.relation } : {}),
      ...(input.gotra !== undefined ? { gotra: cleanNullableText(input.gotra) } : {}),
      ...(input.nakshatra !== undefined ? { nakshatra: cleanNullableText(input.nakshatra) } : {}),
      ...(input.rashi !== undefined ? { rashi: cleanNullableText(input.rashi) } : {}),
      ...(input.dob !== undefined ? { dob: cleanNullableText(input.dob) } : {}),
      ...(input.tob !== undefined ? { tob: cleanNullableText(input.tob) } : {}),
      ...(input.pob !== undefined ? { pob: cleanNullableText(input.pob) } : {}),
      ...(input.includeInSankalp !== undefined ? { includeInSankalp: input.includeInSankalp } : {}),
      ...(input.notes !== undefined ? { notes: cleanNullableText(input.notes) } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(familyMember.id, normalizedId), eq(familyMember.userId, userId)))
    .returning();

  if (!updated) {
    throw new AccountProfileError(
      "Failed to update family member.",
      500,
      "FAMILY_MEMBER_UPDATE_FAILED"
    );
  }

  await syncDefaultSankalpProfile(userId, { createIfMissing: false });
  return toFamilyMemberDto(updated);
}

export async function deleteFamilyMember(
  userId: string,
  id: string
): Promise<{ deleted: true; id: string }> {
  const normalizedId = id.trim();
  if (!normalizedId) {
    throw new AccountProfileError("Family member ID is required.", 400, "INVALID_FAMILY_MEMBER_ID");
  }

  const db = getDb();
  const [deleted] = await db
    .delete(familyMember)
    .where(and(eq(familyMember.id, normalizedId), eq(familyMember.userId, userId)))
    .returning({ id: familyMember.id });

  if (!deleted) {
    throw new AccountProfileError("Family member not found.", 404, "FAMILY_MEMBER_NOT_FOUND");
  }

  await syncDefaultSankalpProfile(userId, { createIfMissing: false });
  return { deleted: true, id: deleted.id };
}
