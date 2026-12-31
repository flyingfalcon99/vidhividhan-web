import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  AddressBillingError,
  deleteUserAddress,
  updateUserAddress,
} from "@/modules/account/address-billing.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = await requireApiSession();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const address = await updateUserAddress(actor.userId, id, body);
    return NextResponse.json({ address });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof AddressBillingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[PATCH /api/account/addresses/[id]] Failed:", error);
    return NextResponse.json({ error: "Unable to update delivery address." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const actor = await requireApiSession();
    const { id } = await context.params;
    const result = await deleteUserAddress(actor.userId, id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof AddressBillingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[DELETE /api/account/addresses/[id]] Failed:", error);
    return NextResponse.json({ error: "Unable to delete delivery address." }, { status: 500 });
  }
}
