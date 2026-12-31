import { NextRequest, NextResponse } from "next/server";
import { ADMIN_PANEL_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import {
  RitualOpsError,
  listRitualOpsBookings,
  listStaffAssignableUsers,
} from "@/modules/admin/ritual-ops.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireApiRole(ADMIN_PANEL_ROLES);
    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status") ?? undefined;
    const archetype = searchParams.get("archetype") ?? undefined;
    const assignedStaffId = searchParams.get("assignedStaffId") ?? undefined;
    const search = searchParams.get("search") ?? undefined;

    const [bookings, staff] = await Promise.all([
      listRitualOpsBookings(
        { userId: actor.userId, role: actor.role },
        { status, archetype, assignedStaffId, search }
      ),
      listStaffAssignableUsers(),
    ]);

    return NextResponse.json(
      {
        bookings,
        staff,
        actor: {
          userId: actor.userId,
          role: actor.role,
          name: actor.name,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    if (err instanceof RitualOpsError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/admin/bookings] GET failed:", err);
    return NextResponse.json({ error: "Failed to load ritual bookings." }, { status: 500 });
  }
}
