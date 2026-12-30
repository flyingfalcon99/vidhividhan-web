import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/rbac";
import {
  AstrologyError,
  getEntitledReportDownload,
} from "@/modules/astrology/astrology-report.service";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ entitlementId: string }> }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      {
        error: "Authentication required to download astrology reports.",
        code: "UNAUTHORIZED",
      },
      { status: 401 }
    );
  }

  const { entitlementId } = await params;
  const normalizedId = entitlementId.trim();
  if (!normalizedId) {
    return NextResponse.json(
      { error: "Invalid entitlement identifier.", code: "INVALID_ENTITLEMENT_ID" },
      { status: 400 }
    );
  }

  const role = (session.user as { role?: string }).role ?? "user";

  try {
    const result = await getEntitledReportDownload(normalizedId, {
      userId: session.user.id,
      role,
    });

    return NextResponse.json(
      {
        downloadUrl: result.downloadUrl,
        entitlementCode: result.entitlementCode,
        expiresInSeconds: result.expiresInSeconds,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof AstrologyError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[GET /api/reports/[entitlementId]/download] Download failed:", error);
    return NextResponse.json(
      { error: "Unable to prepare report download right now." },
      { status: 500 }
    );
  }
}
