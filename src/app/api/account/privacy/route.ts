import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  PrivacyConsentError,
  listUserConsents,
  recordUserConsent,
} from "@/modules/account/privacy-consent.service";
import type { ConsentType } from "@/modules/account/account.types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}

export async function GET() {
  try {
    const actor = await requireApiSession();
    const consents = await listUserConsents(actor.userId);
    return NextResponse.json(consents);
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[GET /api/account/privacy] Failed:", error);
    return NextResponse.json({ error: "Unable to load privacy consents." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireApiSession();
    const body = (await request.json().catch(() => null)) as {
      consentType?: ConsentType;
      granted?: boolean;
    } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const consent = await recordUserConsent(actor.userId, {
      consentType: body.consentType as ConsentType,
      granted: body.granted as boolean,
      ipAddress: extractClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    const overview = await listUserConsents(actor.userId);
    return NextResponse.json({ consent, ...overview }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof PrivacyConsentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/account/privacy] Failed:", error);
    return NextResponse.json({ error: "Unable to update consent record." }, { status: 500 });
  }
}
