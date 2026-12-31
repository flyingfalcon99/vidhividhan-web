import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  SupportServiceError,
  createSupportTicket,
  listUserSupportTickets,
} from "@/modules/account/support.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireApiSession();
    const tickets = await listUserSupportTickets(actor.userId);
    return NextResponse.json({ tickets });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[GET /api/account/support] Failed:", error);
    return NextResponse.json({ error: "Unable to load support tickets." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireApiSession();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const ticket = await createSupportTicket(actor.userId, actor.email, body);
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthGuardError || error instanceof SupportServiceError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/account/support] Failed:", error);
    return NextResponse.json({ error: "Unable to create support ticket." }, { status: 500 });
  }
}
