import { NextRequest, NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import {
  ReminderError,
  createLifeEventReminder,
  listLifeEventReminders,
} from "@/modules/account/reminders.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireApiSession();
    const reminders = await listLifeEventReminders(actor.userId);
    return NextResponse.json({ reminders }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/reminders] GET failed:", err);
    return NextResponse.json({ error: "Failed to load reminders." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireApiSession();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const reminder = await createLifeEventReminder(actor.userId, body);
    return NextResponse.json({ reminder }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthGuardError || err instanceof ReminderError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/reminders] POST failed:", err);
    return NextResponse.json({ error: "Failed to create reminder." }, { status: 500 });
  }
}
