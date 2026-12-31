import { NextRequest, NextResponse } from "next/server";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { GstExportError, generateMonthlyGstCsv } from "@/modules/admin/gst-export.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IST_OFFSET_MS = 330 * 60 * 1000;

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || null;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}

function getDefaultIstYearMonth(): { year: number; month: number } {
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  return {
    year: istNow.getUTCFullYear(),
    month: istNow.getUTCMonth() + 1,
  };
}

export async function GET(request: NextRequest) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const searchParams = request.nextUrl.searchParams;
    const defaults = getDefaultIstYearMonth();

    const yearRaw = searchParams.get("year");
    const monthRaw = searchParams.get("month");
    const format = (searchParams.get("format") ?? "csv").trim().toLowerCase();

    const year = yearRaw !== null ? Number(yearRaw) : defaults.year;
    const month = monthRaw !== null ? Number(monthRaw) : defaults.month;

    if (!Number.isInteger(year) || !Number.isInteger(month)) {
      return NextResponse.json(
        { error: "Query parameters `year` and `month` must be valid integers." },
        { status: 400 }
      );
    }

    const isJsonPreview = format === "json";
    const result = await generateMonthlyGstCsv(
      {
        userId: actor.userId,
        role: actor.role,
        ipAddress: getClientIp(request),
      },
      {
        year,
        month,
        skipAudit: isJsonPreview,
      }
    );

    if (isJsonPreview) {
      return NextResponse.json({
        year,
        month,
        filename: result.filename,
        rowCount: result.rowCount,
        totals: result.totals,
        rows: result.rows,
      });
    }

    return new NextResponse(result.csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    if (error instanceof GstExportError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[GET /api/admin/reports/gst-csv] Failed to generate GSTR-1 export:", error);
    return NextResponse.json(
      { error: "Unable to generate monthly GSTR-1 CSV right now." },
      { status: 500 }
    );
  }
}
