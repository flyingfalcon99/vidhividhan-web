import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import { getUserSupportTicket } from "@/modules/account/support.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const actor = await requireApiSession();
    const { id } = await context.params;

    if (!id?.trim()) {
      return NextResponse.json({ error: "Support ticket ID is required." }, { status: 400 });
    }

    const ticket = await getUserSupportTicket(actor.userId, id);
    if (!ticket) {
      return NextResponse.json(
        { error: "Support ticket not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ticket });
  } catch (error) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("[GET /api/account/support/[id]] Failed:", error);
    return NextResponse.json({ error: "Unable to load support ticket." }, { status: 500 });
  }
}
