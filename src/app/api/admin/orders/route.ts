import { NextRequest, NextResponse } from "next/server";
import { ADMIN_MANAGER_ROLES, AuthGuardError, requireApiRole } from "@/modules/auth/rbac";
import { AdminOrderError, listAdminOrders } from "@/modules/admin/order-admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireApiRole(ADMIN_MANAGER_ROLES);

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const limitParam = searchParams.get("limit");
    const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : undefined;
    const limit =
      typeof parsedLimit === "number" && Number.isFinite(parsedLimit) ? parsedLimit : undefined;

    const orders = await listAdminOrders({ status, search, limit });
    return NextResponse.json({ orders });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    if (error instanceof AdminOrderError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[GET /api/admin/orders] Failed to list orders:", error);
    return NextResponse.json({ error: "Unable to load admin orders right now." }, { status: 500 });
  }
}
