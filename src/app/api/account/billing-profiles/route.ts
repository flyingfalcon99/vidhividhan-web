import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  AddressBillingError,
  createBillingProfile,
  listBillingProfiles,
} from "@/modules/account/address-billing.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireApiSession();
    const billingProfiles = await listBillingProfiles(actor.userId);
    return NextResponse.json({ billingProfiles });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[GET /api/account/billing-profiles] Failed:", error);
    return NextResponse.json({ error: "Unable to load GST billing profiles." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireApiSession();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const billingProfile = await createBillingProfile(actor.userId, body);
    return NextResponse.json({ billingProfile }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof AddressBillingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/account/billing-profiles] Failed:", error);
    return NextResponse.json({ error: "Unable to save GST billing profile." }, { status: 500 });
  }
}
