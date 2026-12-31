import { NextRequest, NextResponse } from "next/server";
import { ADMIN_PANEL_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { RitualOpsError, assignBookingStaffAndStatus } from "@/modules/admin/ritual-ops.service";

export const dynamic = "force-dynamic";

function extractClientIp(request: NextRequest): string | null {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null
  );
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiRole(ADMIN_PANEL_ROLES);
    const { id } = await params;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const booking = await assignBookingStaffAndStatus(
      {
        userId: actor.userId,
        role: actor.role,
        ipAddress: extractClientIp(request),
      },
      id,
      body
    );

    return NextResponse.json({ booking }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof RitualOpsError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/admin/bookings/[id]/assign] PATCH failed:", err);
    return NextResponse.json({ error: "Failed to update ritual assignment." }, { status: 500 });
  }
}
