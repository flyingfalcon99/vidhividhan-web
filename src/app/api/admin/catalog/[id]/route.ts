import { NextRequest, NextResponse } from "next/server";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import {
  CatalogAdminError,
  deleteAdminCatalogItem,
  updateAdminCatalogItem,
} from "@/modules/admin/catalog-admin.service";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function extractClientIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || null;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}

function handleRouteError(err: unknown, context: string) {
  if (err instanceof AuthGuardError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.statusCode, headers: NO_STORE_HEADERS }
    );
  }
  if (err instanceof CatalogAdminError) {
    return NextResponse.json(
      {
        error: err.message,
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      },
      { status: err.statusCode, headers: NO_STORE_HEADERS }
    );
  }
  console.error(`[api/admin/catalog/[id]] ${context} failed:`, err);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500, headers: NO_STORE_HEADERS }
  );
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await params;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const item = await updateAdminCatalogItem(
      {
        userId: actor.userId,
        role: actor.role,
        email: actor.email,
        name: actor.name,
        ipAddress: extractClientIp(request),
      },
      id,
      body
    );

    return NextResponse.json({ item }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    return handleRouteError(err, "PATCH");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireApiRole(ADMIN_MANAGER_ROLES);
    const { id } = await params;

    const result = await deleteAdminCatalogItem(
      {
        userId: actor.userId,
        role: actor.role,
        email: actor.email,
        name: actor.name,
        ipAddress: extractClientIp(request),
      },
      id
    );

    return NextResponse.json({ ok: true, ...result }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    return handleRouteError(err, "DELETE");
  }
}
