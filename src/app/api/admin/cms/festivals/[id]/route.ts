import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { deleteAdminFestival, updateAdminFestival } from "@/modules/cms/cms-admin.service";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await context.params;
    const body = await request.json();
    const festival = await updateAdminFestival(actor, id, body);
    if (!festival) {
      return NextResponse.json({ error: "Festival campaign not found." }, { status: 404 });
    }
    return NextResponse.json({ festival });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid campaign update.", issues: err.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to update festival campaign." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await context.params;
    const deleted = await deleteAdminFestival(actor, id);
    if (!deleted) {
      return NextResponse.json({ error: "Festival campaign not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to delete festival campaign." }, { status: 500 });
  }
}
