import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  AddressBillingError,
  createUserAddress,
  listUserAddresses,
} from "@/modules/account/address-billing.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireApiSession();
    const addresses = await listUserAddresses(actor.userId);
    return NextResponse.json({ addresses });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[GET /api/account/addresses] Failed:", error);
    return NextResponse.json({ error: "Unable to load saved addresses." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireApiSession();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const address = await createUserAddress(actor.userId, body);
    return NextResponse.json({ address }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof AddressBillingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/account/addresses] Failed:", error);
    return NextResponse.json({ error: "Unable to save delivery address." }, { status: 500 });
  }
}
