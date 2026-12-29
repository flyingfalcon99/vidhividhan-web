import { NextResponse } from "next/server";
import { getPool } from "@/db";
import { getCache } from "@/lib/redis";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const env = getEnv();

  let dbStatus: "ok" | "unconfigured" | "error" = "unconfigured";
  let dbLatencyMs: number | null = null;

  if (env.DATABASE_URL) {
    const dbStart = Date.now();
    try {
      await getPool().query("SELECT 1");
      dbStatus = "ok";
      dbLatencyMs = Date.now() - dbStart;
    } catch {
      dbStatus = "error";
    }
  }

  const cache = getCache();
  let redisStatus: "ok" | "error" = "ok";
  let redisLatencyMs: number | null = null;

  const cacheStart = Date.now();
  try {
    const pong = await cache.ping();
    redisStatus = pong ? "ok" : "error";
    redisLatencyMs = Date.now() - cacheStart;
  } catch {
    redisStatus = "error";
  }

  const healthy = dbStatus !== "error" && redisStatus === "ok";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "vidhividhan-web",
      timestamp: new Date().toISOString(),
      totalLatencyMs: Date.now() - startedAt,
      checks: {
        database: { status: dbStatus, latencyMs: dbLatencyMs },
        cache: { status: redisStatus, mode: cache.mode, latencyMs: redisLatencyMs },
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
