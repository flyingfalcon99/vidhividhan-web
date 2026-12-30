import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { dispatchUpcomingBookingReminders } from "@/modules/booking/reminder.service";

export const dynamic = "force-dynamic";

function isAuthorizedCronRequest(request: Request): boolean {
  const { CRON_SECRET, NODE_ENV } = getEnv();
  const expectedSecret = CRON_SECRET.trim();

  if (!expectedSecret) {
    return NODE_ENV !== "production";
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

async function handleBookingReminders(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await dispatchUpcomingBookingReminders();
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to dispatch booking reminders";
    console.error("[api/cron/booking-reminders] Dispatch failed:", err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleBookingReminders(request);
}

export async function POST(request: Request) {
  return handleBookingReminders(request);
}
