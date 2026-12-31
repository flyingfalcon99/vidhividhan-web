import crypto from "node:crypto";
import { and, desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { userAddress } from "@/db/schema/account";
import { billingProfile } from "@/db/schema/invoicing";
import {
  billingProfileInputSchema,
  userAddressInputSchema,
  type BillingProfileDto,
  type UserAddressDto,
} from "./account.types";

export class AddressBillingError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "AddressBillingError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function mapAddressRow(row: typeof userAddress.$inferSelect): UserAddressDto {
  return {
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
  };
}

function mapBillingProfileRow(row: typeof billingProfile.$inferSelect): BillingProfileDto {
  return {
    id: row.id,
    label: row.label,
    gstin: row.gstin,
    legalName: row.legalName,
    registeredAddress: row.registeredAddress,
    stateCode: row.stateCode,
    countryCode: row.countryCode,
    isDefault: row.isDefault,
    createdAt: row.createdAt.toISOString(),
  };
}

function formatZodError(issues: Array<{ path: (string | number)[]; message: string }>): string {
  const first = issues[0];
  if (!first) return "Invalid input payload.";
  const path = first.path.length > 0 ? `${first.path.join(".")}: ` : "";
  return `${path}${first.message}`;
}

export async function listUserAddresses(userId: string): Promise<UserAddressDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(userAddress)
    .where(eq(userAddress.userId, userId))
    .orderBy(
      desc(userAddress.isDefaultShipping),
      desc(userAddress.isDefaultPrasadam),
      desc(userAddress.createdAt)
    );

  return rows.map(mapAddressRow);
}

export async function createUserAddress(userId: string, input: unknown): Promise<UserAddressDto> {
  const parsed = userAddressInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AddressBillingError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const data = parsed.data;
  const effectiveDefaultShipping =
    data.addressPurpose === "PRASADAM" ? false : Boolean(data.isDefaultShipping);
  const effectiveDefaultPrasadam =
    data.addressPurpose === "SHIPPING" ? false : Boolean(data.isDefaultPrasadam);

  const db = getDb();
  const now = new Date();
  const id = crypto.randomUUID();

  const created = await db.transaction(async (tx) => {
    if (effectiveDefaultShipping) {
      await tx
        .update(userAddress)
        .set({ isDefaultShipping: false, updatedAt: now })
        .where(and(eq(userAddress.userId, userId), eq(userAddress.isDefaultShipping, true)));
    }

    if (effectiveDefaultPrasadam) {
      await tx
        .update(userAddress)
        .set({ isDefaultPrasadam: false, updatedAt: now })
        .where(and(eq(userAddress.userId, userId), eq(userAddress.isDefaultPrasadam, true)));
    }

    const [inserted] = await tx
      .insert(userAddress)
      .values({
        id,
        userId,
        label: data.label,
        addressPurpose: data.addressPurpose,
        fullName: data.fullName,
        phone: data.phone,
        line1: data.line1,
        line2: data.line2 && data.line2.length > 0 ? data.line2 : null,
        city: data.city,
        stateCode: data.stateCode.toUpperCase(),
        postalCode: data.postalCode,
        countryCode: data.countryCode.toUpperCase(),
        isDefaultShipping: effectiveDefaultShipping,
        isDefaultPrasadam: effectiveDefaultPrasadam,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  });

  if (!created) {
    throw new AddressBillingError("Failed to save delivery address.", 500, "INSERT_FAILED");
  }

  return mapAddressRow(created);
}

export async function updateUserAddress(
  userId: string,
  id: string,
  input: unknown
): Promise<UserAddressDto> {
  if (!id?.trim()) {
    throw new AddressBillingError("Address ID is required.", 400, "INVALID_ID");
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(userAddress)
    .where(and(eq(userAddress.id, id), eq(userAddress.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new AddressBillingError("Address not found.", 404, "NOT_FOUND");
  }

  const patch = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const merged = {
    label: patch.label ?? existing.label,
    addressPurpose: patch.addressPurpose ?? existing.addressPurpose,
    fullName: patch.fullName ?? existing.fullName,
    phone: patch.phone ?? existing.phone,
    line1: patch.line1 ?? existing.line1,
    line2: patch.line2 !== undefined ? patch.line2 : existing.line2,
    city: patch.city ?? existing.city,
    stateCode: patch.stateCode ?? existing.stateCode,
    postalCode: patch.postalCode ?? existing.postalCode,
    countryCode: patch.countryCode ?? existing.countryCode,
    isDefaultShipping:
      patch.isDefaultShipping !== undefined ? patch.isDefaultShipping : existing.isDefaultShipping,
    isDefaultPrasadam:
      patch.isDefaultPrasadam !== undefined ? patch.isDefaultPrasadam : existing.isDefaultPrasadam,
  };

  const parsed = userAddressInputSchema.safeParse(merged);
  if (!parsed.success) {
    throw new AddressBillingError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const data = parsed.data;
  const effectiveDefaultShipping =
    data.addressPurpose === "PRASADAM" ? false : Boolean(data.isDefaultShipping);
  const effectiveDefaultPrasadam =
    data.addressPurpose === "SHIPPING" ? false : Boolean(data.isDefaultPrasadam);
  const now = new Date();

  const updated = await db.transaction(async (tx) => {
    if (effectiveDefaultShipping) {
      await tx
        .update(userAddress)
        .set({ isDefaultShipping: false, updatedAt: now })
        .where(
          and(
            eq(userAddress.userId, userId),
            ne(userAddress.id, id),
            eq(userAddress.isDefaultShipping, true)
          )
        );
    }

    if (effectiveDefaultPrasadam) {
      await tx
        .update(userAddress)
        .set({ isDefaultPrasadam: false, updatedAt: now })
        .where(
          and(
            eq(userAddress.userId, userId),
            ne(userAddress.id, id),
            eq(userAddress.isDefaultPrasadam, true)
          )
        );
    }

    const [row] = await tx
      .update(userAddress)
      .set({
        label: data.label,
        addressPurpose: data.addressPurpose,
        fullName: data.fullName,
        phone: data.phone,
        line1: data.line1,
        line2: data.line2 && data.line2.length > 0 ? data.line2 : null,
        city: data.city,
        stateCode: data.stateCode.toUpperCase(),
        postalCode: data.postalCode,
        countryCode: data.countryCode.toUpperCase(),
        isDefaultShipping: effectiveDefaultShipping,
        isDefaultPrasadam: effectiveDefaultPrasadam,
        updatedAt: now,
      })
      .where(and(eq(userAddress.id, id), eq(userAddress.userId, userId)))
      .returning();

    return row;
  });

  if (!updated) {
    throw new AddressBillingError("Address not found.", 404, "NOT_FOUND");
  }

  return mapAddressRow(updated);
}

export async function deleteUserAddress(
  userId: string,
  id: string
): Promise<{ deleted: true; id: string }> {
  if (!id?.trim()) {
    throw new AddressBillingError("Address ID is required.", 400, "INVALID_ID");
  }

  const db = getDb();
  const [deleted] = await db
    .delete(userAddress)
    .where(and(eq(userAddress.id, id), eq(userAddress.userId, userId)))
    .returning({ id: userAddress.id });

  if (!deleted) {
    throw new AddressBillingError("Address not found.", 404, "NOT_FOUND");
  }

  return { deleted: true, id: deleted.id };
}

export async function listBillingProfiles(userId: string): Promise<BillingProfileDto[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(billingProfile)
    .where(eq(billingProfile.userId, userId))
    .orderBy(desc(billingProfile.isDefault), desc(billingProfile.createdAt));

  return rows.map(mapBillingProfileRow);
}

export async function createBillingProfile(
  userId: string,
  input: unknown
): Promise<BillingProfileDto> {
  const parsed = billingProfileInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AddressBillingError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const data = parsed.data;
  const db = getDb();
  const now = new Date();
  const id = crypto.randomUUID();

  const created = await db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx
        .update(billingProfile)
        .set({ isDefault: false, updatedAt: now })
        .where(and(eq(billingProfile.userId, userId), eq(billingProfile.isDefault, true)));
    }

    const [inserted] = await tx
      .insert(billingProfile)
      .values({
        id,
        userId,
        label: data.label,
        gstin: data.gstin,
        legalName: data.legalName,
        registeredAddress: {
          line1: data.registeredAddress.line1,
          ...(data.registeredAddress.line2 ? { line2: data.registeredAddress.line2 } : {}),
          city: data.registeredAddress.city,
          postalCode: data.registeredAddress.postalCode,
        },
        stateCode: data.stateCode.toUpperCase(),
        countryCode: data.countryCode.toUpperCase(),
        isDefault: data.isDefault,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  });

  if (!created) {
    throw new AddressBillingError("Failed to save GST billing profile.", 500, "INSERT_FAILED");
  }

  return mapBillingProfileRow(created);
}

export async function updateBillingProfile(
  userId: string,
  id: string,
  input: unknown
): Promise<BillingProfileDto> {
  if (!id?.trim()) {
    throw new AddressBillingError("Billing profile ID is required.", 400, "INVALID_ID");
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(billingProfile)
    .where(and(eq(billingProfile.id, id), eq(billingProfile.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new AddressBillingError("Billing profile not found.", 404, "NOT_FOUND");
  }

  const patch = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const merged = {
    label: patch.label ?? existing.label,
    gstin: patch.gstin !== undefined ? (patch.gstin ?? "") : (existing.gstin ?? ""),
    legalName: patch.legalName ?? existing.legalName,
    registeredAddress: patch.registeredAddress ?? existing.registeredAddress,
    stateCode: patch.stateCode ?? existing.stateCode,
    countryCode: patch.countryCode ?? existing.countryCode,
    isDefault: patch.isDefault !== undefined ? patch.isDefault : existing.isDefault,
  };

  const parsed = billingProfileInputSchema.safeParse(merged);
  if (!parsed.success) {
    throw new AddressBillingError(formatZodError(parsed.error.issues), 400, "VALIDATION_ERROR");
  }

  const data = parsed.data;
  const now = new Date();

  const updated = await db.transaction(async (tx) => {
    if (data.isDefault) {
      await tx
        .update(billingProfile)
        .set({ isDefault: false, updatedAt: now })
        .where(
          and(
            eq(billingProfile.userId, userId),
            ne(billingProfile.id, id),
            eq(billingProfile.isDefault, true)
          )
        );
    }

    const [row] = await tx
      .update(billingProfile)
      .set({
        label: data.label,
        gstin: data.gstin,
        legalName: data.legalName,
        registeredAddress: {
          line1: data.registeredAddress.line1,
          ...(data.registeredAddress.line2 ? { line2: data.registeredAddress.line2 } : {}),
          city: data.registeredAddress.city,
          postalCode: data.registeredAddress.postalCode,
        },
        stateCode: data.stateCode.toUpperCase(),
        countryCode: data.countryCode.toUpperCase(),
        isDefault: data.isDefault,
        updatedAt: now,
      })
      .where(and(eq(billingProfile.id, id), eq(billingProfile.userId, userId)))
      .returning();

    return row;
  });

  if (!updated) {
    throw new AddressBillingError("Billing profile not found.", 404, "NOT_FOUND");
  }

  return mapBillingProfileRow(updated);
}

export async function deleteBillingProfile(
  userId: string,
  id: string
): Promise<{ deleted: true; id: string }> {
  if (!id?.trim()) {
    throw new AddressBillingError("Billing profile ID is required.", 400, "INVALID_ID");
  }

  const db = getDb();
  const [deleted] = await db
    .delete(billingProfile)
    .where(and(eq(billingProfile.id, id), eq(billingProfile.userId, userId)))
    .returning({ id: billingProfile.id });

  if (!deleted) {
    throw new AddressBillingError("Billing profile not found.", 404, "NOT_FOUND");
  }

  return { deleted: true, id: deleted.id };
}
