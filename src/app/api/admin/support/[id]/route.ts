import { NextRequest, NextResponse } from "next/server";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { AdminSupportError, updateAdminSupportTicket } from "@/modules/admin/support-admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || null;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const ticket = await updateAdminSupportTicket(
      {
        userId: actor.userId,
        role: actor.role,
        ipAddress: getClientIp(request),
      },
      id,
      body
    );

    return NextResponse.json({ ticket });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    if (error instanceof AdminSupportError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[PATCH /api/admin/support/[id]] Failed to update support ticket:", error);
    return NextResponse.json(
      { error: "Unable to update support ticket right now." },
      { status: 500 }
    );
  }
}
