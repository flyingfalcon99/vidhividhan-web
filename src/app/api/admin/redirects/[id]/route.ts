import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { deleteAdminRedirect, updateAdminRedirect } from "@/modules/seo/redirect.service";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await context.params;
    const body = await request.json();
    const redirect = await updateAdminRedirect(actor, id, body);
    if (!redirect) {
      return NextResponse.json({ error: "Redirect rule not found." }, { status: 404 });
    }
    return NextResponse.json({ redirect });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid redirect update.", issues: err.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to update redirect rule." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await context.params;
    const deleted = await deleteAdminRedirect(actor, id);
    if (!deleted) {
      return NextResponse.json({ error: "Redirect rule not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to delete redirect rule." }, { status: 500 });
  }
}
