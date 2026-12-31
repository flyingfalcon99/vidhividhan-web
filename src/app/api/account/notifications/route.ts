import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  PrivacyConsentError,
  getNotificationPreferences,
  updateNotificationPreferences,
} from "@/modules/account/privacy-consent.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireApiSession();
    const preferences = await getNotificationPreferences(actor.userId);
    return NextResponse.json({ preferences });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[GET /api/account/notifications] Failed:", error);
    return NextResponse.json(
      { error: "Unable to load notification preferences." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const actor = await requireApiSession();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const preferences = await updateNotificationPreferences(actor.userId, body);
    return NextResponse.json({ preferences });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof PrivacyConsentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[PUT /api/account/notifications] Failed:", error);
    return NextResponse.json(
      { error: "Unable to save notification preferences." },
      { status: 500 }
    );
  }
}
