import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  PrivacyConsentError,
  generatePersonalDataExport,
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
    const payload = await generatePersonalDataExport(actor.userId, {
      ipAddress: extractClientIp(request),
      userAgent: request.headers.get("user-agent"),
      actorRole: actor.role,
    });

    const dateStamp = payload.exportedAt.slice(0, 10);
    const filename = `vidhividhan-personal-data-${dateStamp}.json`;

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof PrivacyConsentError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/account/privacy/export] Failed:", error);
    return NextResponse.json(
      { error: "Unable to generate personal data export." },
      { status: 500 }
    );
  }
}
