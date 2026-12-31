import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { createAdminBlog, listAllAdminBlogs } from "@/modules/cms/cms-admin.service";

export async function GET() {
  try {
    await requireApiRole(ADMIN_MANAGER_ROLES);
    const posts = await listAllAdminBlogs();
    return NextResponse.json({ posts });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to load blog posts." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const body = await request.json();
    const post = await createAdminBlog(actor, body);
    return NextResponse.json({ post }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid blog payload.", issues: err.issues },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to create blog post." }, { status: 500 });
  }
}
