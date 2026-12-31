import { NextResponse } from "next/server";
import { AuthGuardError, requireApiSession } from "@/modules/auth/rbac";
import { getAccountOverview } from "@/modules/account/account-overview.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireApiSession();
    const overview = await getAccountOverview(actor.userId);
    return NextResponse.json({ overview }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthGuardError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/account/overview] GET failed:", err);
    return NextResponse.json({ error: "Failed to load account overview." }, { status: 500 });
  }
}
