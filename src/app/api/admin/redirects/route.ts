import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { createAdminRedirect, listAdminRedirects } from "@/modules/seo/redirect.service";

export async function GET() {
  try {
    await requireApiRole(ADMIN_MANAGER_ROLES);
    const redirects = await listAdminRedirects();
    return NextResponse.json({ redirects });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load redirects." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const body = await request.json();
    const redirect = await createAdminRedirect(actor, body);
    return NextResponse.json({ redirect }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid redirect rule.", issues: err.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to create redirect rule." }, { status: 500 });
  }
}
