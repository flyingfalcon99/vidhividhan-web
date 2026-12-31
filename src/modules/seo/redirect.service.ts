import crypto from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { urlRedirect } from "@/db/schema/cms";
import { getEnv } from "@/lib/env";
import { getCache } from "@/lib/redis";
import { recordAdminAuditLog } from "@/modules/admin/audit.service";
import { urlRedirectInputSchema, type UrlRedirectRule } from "@/modules/cms/cms.types";

const REDIRECT_CACHE_PREFIX = "vv:redirect:v1:";
const REDIRECT_CACHE_TTL_SECONDS = 600; // 10 minutes

export function normalizeRedirectPath(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed) return "/";
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const withoutTrailing = withLeading.replace(/\/+$/, "").toLowerCase();
  return withoutTrailing || "/";
}

function toDto(row: typeof urlRedirect.$inferSelect): UrlRedirectRule {
  return {
    id: row.id,
    sourcePath: row.sourcePath,
    targetPath: row.targetPath,
    statusCode: row.statusCode,
    sourceOrigin: row.sourceOrigin,
    active: row.active,
    hitCount: row.hitCount,
    lastHitAt: row.lastHitAt ? row.lastHitAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function bustRedirectCache(sourcePath: string): Promise<void> {
  const normalized = normalizeRedirectPath(sourcePath);
  try {
    await getCache().del(`${REDIRECT_CACHE_PREFIX}${normalized}`);
  } catch {
    // Non-fatal if cache is unavailable
  }
}

/**
 * Redis-cached 301/308 redirect lookup used by the redirect resolver endpoint / server helpers.
 * Caches negative lookups as `"__MISS__"` to prevent Postgres queries on normal storefront traffic.
 */
export async function resolveRedirectForPath(
  pathname: string
): Promise<{ targetPath: string; statusCode: number } | null> {
  const normalized = normalizeRedirectPath(pathname);
  const cacheKey = `${REDIRECT_CACHE_PREFIX}${normalized}`;

  try {
    const cached = await getCache().get<string | { targetPath: string; statusCode: number }>(
      cacheKey
    );
    if (cached === "__MISS__") return null;
    if (cached) {
      const parsed =
        typeof cached === "string"
          ? (JSON.parse(cached) as { targetPath: string; statusCode: number })
          : cached;
      if (parsed?.targetPath) return parsed;
    }
  } catch {
    // Fall through to DB
  }

  if (!getEnv().DATABASE_URL) return null;

  const db = getDb();
  const [row] = await db
    .select()
    .from(urlRedirect)
    .where(and(eq(urlRedirect.sourcePath, normalized), eq(urlRedirect.active, true)))
    .limit(1);

  if (!row) {
    try {
      await getCache().set(cacheKey, "__MISS__", REDIRECT_CACHE_TTL_SECONDS);
    } catch {
      // ignore
    }
    return null;
  }

  const result = { targetPath: row.targetPath, statusCode: row.statusCode };

  try {
    await getCache().set(cacheKey, JSON.stringify(result), REDIRECT_CACHE_TTL_SECONDS);
  } catch {
    // ignore
  }

  // Non-blocking hit counter increment
  void db
    .update(urlRedirect)
    .set({ hitCount: sql`${urlRedirect.hitCount} + 1`, lastHitAt: new Date() })
    .where(eq(urlRedirect.id, row.id))
    .catch(() => undefined);

  return result;
}

export async function listAdminRedirects(): Promise<UrlRedirectRule[]> {
  const rows = await getDb()
    .select()
    .from(urlRedirect)
    .orderBy(desc(urlRedirect.hitCount), desc(urlRedirect.createdAt))
    .limit(500);
  return rows.map(toDto);
}

export async function createAdminRedirect(
  actor: { userId: string; role: string },
  rawInput: unknown
): Promise<UrlRedirectRule> {
  const input = urlRedirectInputSchema.parse(rawInput);
  const now = new Date();
  const id = crypto.randomUUID();

  const [created] = await getDb()
    .insert(urlRedirect)
    .values({
      id,
      sourcePath: input.sourcePath,
      targetPath: input.targetPath,
      statusCode: input.statusCode,
      sourceOrigin: "manual",
      active: input.active,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await bustRedirectCache(input.sourcePath);
  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "SEO_REDIRECT_CREATED",
    entityType: "url_redirect",
    entityId: id,
    diff: { sourcePath: input.sourcePath, targetPath: input.targetPath },
  });

  return toDto(created!);
}

export async function updateAdminRedirect(
  actor: { userId: string; role: string },
  id: string,
  rawInput: unknown
): Promise<UrlRedirectRule | null> {
  const partial = urlRedirectInputSchema.partial().parse(rawInput);
  const db = getDb();
  const [existing] = await db.select().from(urlRedirect).where(eq(urlRedirect.id, id)).limit(1);
  if (!existing) return null;

  const [updated] = await db
    .update(urlRedirect)
    .set({
      ...(partial.sourcePath !== undefined ? { sourcePath: partial.sourcePath } : {}),
      ...(partial.targetPath !== undefined ? { targetPath: partial.targetPath } : {}),
      ...(partial.statusCode !== undefined ? { statusCode: partial.statusCode } : {}),
      ...(partial.active !== undefined ? { active: partial.active } : {}),
      updatedAt: new Date(),
    })
    .where(eq(urlRedirect.id, id))
    .returning();

  await bustRedirectCache(existing.sourcePath);
  if (updated && updated.sourcePath !== existing.sourcePath) {
    await bustRedirectCache(updated.sourcePath);
  }

  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "SEO_REDIRECT_UPDATED",
    entityType: "url_redirect",
    entityId: id,
    diff: {
      sourcePath: updated?.sourcePath,
      targetPath: updated?.targetPath,
      active: updated?.active,
    },
  });

  return updated ? toDto(updated) : null;
}

export async function deleteAdminRedirect(
  actor: { userId: string; role: string },
  id: string
): Promise<boolean> {
  const [deleted] = await getDb()
    .delete(urlRedirect)
    .where(eq(urlRedirect.id, id))
    .returning({ id: urlRedirect.id, sourcePath: urlRedirect.sourcePath });
  if (!deleted) return false;

  await bustRedirectCache(deleted.sourcePath);
  await recordAdminAuditLog({
    actorId: actor.userId,
    actorRole: actor.role,
    action: "SEO_REDIRECT_DELETED",
    entityType: "url_redirect",
    entityId: id,
    diff: { sourcePath: deleted.sourcePath },
  });

  return true;
}
