import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { syncFxRate } from "@/modules/currency/fx.service";

export const dynamic = "force-dynamic";

function isAuthorizedCronRequest(request: Request): boolean {
  const { CRON_SECRET } = getEnv();
  const expectedSecret = CRON_SECRET.trim();

  if (!expectedSecret) {
    return true;
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }

  const providedSecret = authHeader.slice("Bearer ".length).trim();
  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  const providedBuf = Buffer.from(providedSecret, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, providedBuf);
}

async function handleFxSync(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const fx = await syncFxRate();
    return NextResponse.json({ ok: true, fx }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to sync FX rate";
    console.error("[api/cron/fx-sync] Sync failed:", err);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function GET(request: Request) {
  return handleFxSync(request);
}

export async function POST(request: Request) {
  return handleFxSync(request);
}
