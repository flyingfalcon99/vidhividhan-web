import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  AddressBillingError,
  deleteBillingProfile,
  updateBillingProfile,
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

    const billingProfile = await updateBillingProfile(actor.userId, id, body);
    return NextResponse.json({ billingProfile });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof AddressBillingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[PATCH /api/account/billing-profiles/[id]] Failed:", error);
    return NextResponse.json({ error: "Unable to update GST billing profile." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const actor = await requireApiSession();
    const { id } = await context.params;
    const result = await deleteBillingProfile(actor.userId, id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof AddressBillingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[DELETE /api/account/billing-profiles/[id]] Failed:", error);
    return NextResponse.json({ error: "Unable to delete GST billing profile." }, { status: 500 });
  }
}
