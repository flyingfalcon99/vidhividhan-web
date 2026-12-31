import crypto from "node:crypto";
import { getDb } from "@/db";
import { adminAuditLog } from "@/db/schema/operations";

export async function recordAdminAuditLog(params: {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  diff?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(adminAuditLog).values({
      id: crypto.randomUUID(),
      actorId: params.actorId ?? null,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      diff: params.diff ?? {},
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error("[AuditLog] Failed to persist audit log entry:", err);
  }
}
