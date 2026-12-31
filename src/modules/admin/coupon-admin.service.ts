import crypto from "node:crypto";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { coupon, type CouponDiscountType } from "@/db/schema/commerce";
import { getEnv } from "@/lib/env";
import { adminCouponSchema } from "./admin.types";
import { recordAdminAuditLog } from "./audit.service";
import type { AdminActor } from "./catalog-admin.service";

export interface AdminCouponRow {
  id: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minSubtotalInrPaise: number;
  maxDiscountInrPaise: number | null;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export class CouponAdminError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, statusCode = 400, code = "COUPON_ADMIN_ERROR", details?: unknown) {
    super(message);
    this.name = "CouponAdminError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

const adminCouponUpdateSchema = adminCouponSchema.partial();

function isDatabaseConfigured(): boolean {
  return Boolean(getEnv().DATABASE_URL);
}

function extractPgErrorCode(err: unknown): string | null {
  if (!err || typeof err !== "object") return null;
  const record = err as { code?: unknown; cause?: { code?: unknown } };
  if (typeof record.code === "string") return record.code;
  if (record.cause && typeof record.cause.code === "string") return record.cause.code;
  return null;
}

function serializeCoupon(row: typeof coupon.$inferSelect): AdminCouponRow {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    discountType: row.discountType,
    discountValue: row.discountValue,
    minSubtotalInrPaise: row.minSubtotalInrPaise,
    maxDiscountInrPaise: row.maxDiscountInrPaise,
    maxUses: row.maxUses,
    usedCount: row.usedCount,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function validateCouponBusinessRules(params: {
  discountType: CouponDiscountType;
  discountValue: number;
  startsAt: Date | null;
  expiresAt: Date | null;
}) {
  if (params.discountType === "PERCENTAGE" && params.discountValue > 100) {
    throw new CouponAdminError(
      "Percentage discount value must be between 1 and 100.",
      400,
      "INVALID_PERCENTAGE"
    );
  }

  if (params.startsAt && params.expiresAt && params.expiresAt <= params.startsAt) {
    throw new CouponAdminError(
      "Coupon expiry date must be after the start date.",
      400,
      "INVALID_DATE_RANGE"
    );
  }
}

/**
 * Lists all promotional & festival coupons for admin management.
 */
export async function listAdminCoupons(): Promise<AdminCouponRow[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const db = getDb();
  const rows = await db.select().from(coupon).orderBy(desc(coupon.createdAt), asc(coupon.code));

  return rows.map(serializeCoupon);
}

/**
 * Creates a new coupon and records an audit log entry.
 */
export async function createAdminCoupon(
  actor: AdminActor,
  input: unknown
): Promise<AdminCouponRow> {
  const parsed = adminCouponSchema.safeParse(input);
  if (!parsed.success) {
    throw new CouponAdminError(
      "Invalid coupon payload.",
      400,
      "VALIDATION_ERROR",
      parsed.error.flatten()
    );
  }

  const data = parsed.data;
  const startsAt = data.startsAt ? new Date(data.startsAt) : null;
  const expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;

  validateCouponBusinessRules({
    discountType: data.discountType,
    discountValue: data.discountValue,
    startsAt,
    expiresAt,
  });

  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date();

  let inserted: typeof coupon.$inferSelect | undefined;
  try {
    const [row] = await db
      .insert(coupon)
      .values({
        id,
        code: data.code,
        description: data.description,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minSubtotalInrPaise: data.minSubtotalInrPaise,
        maxDiscountInrPaise: data.maxDiscountInrPaise ?? null,
        maxUses: data.maxUses ?? null,
        usedCount: 0,
        startsAt,
        expiresAt,
        active: data.active,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    inserted = row;
  } catch (err) {
    if (extractPgErrorCode(err) === "23505") {
      throw new CouponAdminError(
        `Coupon code "${data.code}" already exists.`,
        409,
        "DUPLICATE_CODE"
      );
    }
    throw err;
  }

  if (!inserted) {
    throw new CouponAdminError("Failed to create coupon.", 500, "INSERT_FAILED");
  }

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "COUPON_CREATED",
    entityType: "coupon",
    entityId: id,
    diff: {
      code: inserted.code,
      discountType: inserted.discountType,
      discountValue: inserted.discountValue,
      minSubtotalInrPaise: inserted.minSubtotalInrPaise,
      maxDiscountInrPaise: inserted.maxDiscountInrPaise,
      maxUses: inserted.maxUses,
      expiresAt: inserted.expiresAt?.toISOString() ?? null,
      active: inserted.active,
    },
    ipAddress: actor.ipAddress ?? null,
  });

  return serializeCoupon(inserted);
}

/**
 * Updates coupon rules or active state and records an audit log entry.
 */
export async function updateAdminCoupon(
  actor: AdminActor,
  id: string,
  input: unknown
): Promise<AdminCouponRow> {
  const couponId = id.trim();
  if (!couponId) {
    throw new CouponAdminError("Coupon ID is required.", 400, "INVALID_ID");
  }

  const parsed = adminCouponUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new CouponAdminError(
      "Invalid coupon update payload.",
      400,
      "VALIDATION_ERROR",
      parsed.error.flatten()
    );
  }

  const data = parsed.data;
  const db = getDb();

  const [existing] = await db.select().from(coupon).where(eq(coupon.id, couponId)).limit(1);

  if (!existing) {
    throw new CouponAdminError("Coupon not found.", 404, "NOT_FOUND");
  }

  const nextDiscountType = data.discountType ?? existing.discountType;
  const nextDiscountValue = data.discountValue ?? existing.discountValue;
  const nextStartsAt =
    data.startsAt !== undefined
      ? data.startsAt
        ? new Date(data.startsAt)
        : null
      : existing.startsAt;
  const nextExpiresAt =
    data.expiresAt !== undefined
      ? data.expiresAt
        ? new Date(data.expiresAt)
        : null
      : existing.expiresAt;

  validateCouponBusinessRules({
    discountType: nextDiscountType,
    discountValue: nextDiscountValue,
    startsAt: nextStartsAt,
    expiresAt: nextExpiresAt,
  });

  const updateValues: Partial<typeof coupon.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (data.code !== undefined) updateValues.code = data.code;
  if (data.description !== undefined) updateValues.description = data.description;
  if (data.discountType !== undefined) updateValues.discountType = data.discountType;
  if (data.discountValue !== undefined) updateValues.discountValue = data.discountValue;
  if (data.minSubtotalInrPaise !== undefined) {
    updateValues.minSubtotalInrPaise = data.minSubtotalInrPaise;
  }
  if (data.maxDiscountInrPaise !== undefined) {
    updateValues.maxDiscountInrPaise = data.maxDiscountInrPaise ?? null;
  }
  if (data.maxUses !== undefined) updateValues.maxUses = data.maxUses ?? null;
  if (data.startsAt !== undefined) updateValues.startsAt = nextStartsAt;
  if (data.expiresAt !== undefined) updateValues.expiresAt = nextExpiresAt;
  if (data.active !== undefined) updateValues.active = data.active;

  let updated: typeof coupon.$inferSelect | undefined;
  try {
    const [row] = await db
      .update(coupon)
      .set(updateValues)
      .where(eq(coupon.id, couponId))
      .returning();
    updated = row;
  } catch (err) {
    if (extractPgErrorCode(err) === "23505") {
      throw new CouponAdminError(
        `Coupon code "${data.code}" already exists.`,
        409,
        "DUPLICATE_CODE"
      );
    }
    throw err;
  }

  if (!updated) {
    throw new CouponAdminError("Failed to update coupon.", 500, "UPDATE_FAILED");
  }

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "COUPON_UPDATED",
    entityType: "coupon",
    entityId: couponId,
    diff: {
      before: {
        code: existing.code,
        discountType: existing.discountType,
        discountValue: existing.discountValue,
        minSubtotalInrPaise: existing.minSubtotalInrPaise,
        maxDiscountInrPaise: existing.maxDiscountInrPaise,
        maxUses: existing.maxUses,
        expiresAt: existing.expiresAt?.toISOString() ?? null,
        active: existing.active,
      },
      after: {
        code: updated.code,
        discountType: updated.discountType,
        discountValue: updated.discountValue,
        minSubtotalInrPaise: updated.minSubtotalInrPaise,
        maxDiscountInrPaise: updated.maxDiscountInrPaise,
        maxUses: updated.maxUses,
        expiresAt: updated.expiresAt?.toISOString() ?? null,
        active: updated.active,
      },
    },
    ipAddress: actor.ipAddress ?? null,
  });

  return serializeCoupon(updated);
}

/**
 * Deletes an unused coupon, or soft-deactivates a redeemed coupon to preserve
 * historical redemption integrity — always logging to `admin_audit_log`.
 */
export async function deleteAdminCoupon(
  actor: AdminActor,
  id: string
): Promise<{ id: string; code: string; mode: "deleted" | "deactivated" }> {
  const couponId = id.trim();
  if (!couponId) {
    throw new CouponAdminError("Coupon ID is required.", 400, "INVALID_ID");
  }

  const db = getDb();

  const [existing] = await db.select().from(coupon).where(eq(coupon.id, couponId)).limit(1);

  if (!existing) {
    throw new CouponAdminError("Coupon not found.", 404, "NOT_FOUND");
  }

  if (existing.usedCount > 0) {
    await db
      .update(coupon)
      .set({
        active: false,
        updatedAt: new Date(),
      })
      .where(eq(coupon.id, couponId));

    await recordAdminAuditLog({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "COUPON_DEACTIVATED",
      entityType: "coupon",
      entityId: couponId,
      diff: {
        mode: "soft_deactivate",
        reason: "has_redemptions",
        usedCount: existing.usedCount,
        code: existing.code,
      },
      ipAddress: actor.ipAddress ?? null,
    });

    return { id: couponId, code: existing.code, mode: "deactivated" };
  }

  await db.delete(coupon).where(eq(coupon.id, couponId));

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "COUPON_DELETED",
    entityType: "coupon",
    entityId: couponId,
    diff: {
      mode: "hard_delete",
      code: existing.code,
    },
    ipAddress: actor.ipAddress ?? null,
  });

  return { id: couponId, code: existing.code, mode: "deleted" };
}
