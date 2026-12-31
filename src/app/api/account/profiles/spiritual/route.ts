import { NextRequest, NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  AccountProfileError,
  getSpiritualProfile,
  upsertSpiritualProfile,
} from "@/modules/account/profiles.service";

export const dynamic = "force-dynamic";

function extractRequestMeta(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? forwarded.split(",")[0]?.trim() || null
    : request.headers.get("x-real-ip")?.trim() || null;
  const userAgent = request.headers.get("user-agent")?.trim() || null;
  return { ipAddress, userAgent };
}

export async function GET() {
  try {
    const actor = await requireApiSession();
    const profile = await getSpiritualProfile(actor.userId);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/profiles/spiritual] GET failed:", err);
    return NextResponse.json({ error: "Failed to load spiritual profile." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const actor = await requireApiSession();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const profile = await upsertSpiritualProfile(actor.userId, body, extractRequestMeta(request));
    return NextResponse.json({ profile }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError || err instanceof AccountProfileError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/profiles/spiritual] PUT failed:", err);
    return NextResponse.json({ error: "Failed to save spiritual profile." }, { status: 500 });
  }
}
