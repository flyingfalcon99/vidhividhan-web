import { NextRequest, NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  ReminderError,
  deleteLifeEventReminder,
  updateLifeEventReminder,
} from "@/modules/account/reminders.service";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireApiSession();
    const { id } = await params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const reminder = await updateLifeEventReminder(actor.userId, id, body);
    return NextResponse.json({ reminder }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError || err instanceof ReminderError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/reminders/[id]] PATCH failed:", err);
    return NextResponse.json({ error: "Failed to update reminder." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireApiSession();
    const { id } = await params;
    const result = await deleteLifeEventReminder(actor.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError || err instanceof ReminderError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/reminders/[id]] DELETE failed:", err);
    return NextResponse.json({ error: "Failed to delete reminder." }, { status: 500 });
  }
}
