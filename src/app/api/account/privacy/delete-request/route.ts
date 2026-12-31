import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  PrivacyConsentError,
  submitDeletionRequest,
} from "@/modules/account/privacy-consent.service";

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

export async function POST(request: Request) {
  try {
    const actor = await requireApiSession();
    const body = (await request.json().catch(() => null)) as { reason?: string } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const result = await submitDeletionRequest(actor.userId, body.reason ?? "", {
      ipAddress: extractClientIp(request),
      userAgent: request.headers.get("user-agent"),
      actorRole: actor.role,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof PrivacyConsentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/account/privacy/delete-request] Failed:", error);
    return NextResponse.json(
      { error: "Unable to submit account deletion request." },
      { status: 500 }
    );
  }
}
