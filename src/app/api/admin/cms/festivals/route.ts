import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { createAdminFestival, listAllAdminFestivals } from "@/modules/cms/cms-admin.service";

export async function GET() {
  try {
    await requireApiRole(ADMIN_MANAGER_ROLES);
    const festivals = await listAllAdminFestivals();
    return NextResponse.json({ festivals });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load festival campaigns." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const body = await request.json();
    const festival = await createAdminFestival(actor, body);
    return NextResponse.json({ festival }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid campaign payload.", issues: err.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to create festival campaign." }, { status: 500 });
  }
}
