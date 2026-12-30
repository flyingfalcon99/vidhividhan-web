import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/rbac";
import {
  BookingError,
  getBookingByIdOrCode,
  submitBookingIntake,
  type BookingRequester,
} from "@/modules/booking/booking.service";
import type { SubmitBookingIntakeInput } from "@/modules/booking/booking.types";

export const dynamic = "force-dynamic";

async function resolveRequester(
  request: NextRequest,
  bodyGuestEmail?: string | null
): Promise<BookingRequester> {
  const session = await getServerSession();
  const role = (session?.user as { role?: string } | undefined)?.role ?? null;
  const headerEmail = request.headers.get("x-booking-email")?.trim() || null;
  const queryEmail = new URL(request.url).searchParams.get("email")?.trim() || null;

  return {
    userId: session?.user?.id ?? null,
    role,
    email: session?.user?.email ?? headerEmail ?? bodyGuestEmail?.trim() ?? queryEmail ?? null,
  };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const requester = await resolveRequester(request);

  if (!requester.userId && !requester.email && !requester.role) {
    return NextResponse.json(
      { error: "Authentication or booking email is required." },
      { status: 401 }
    );
  }

  try {
    const booking = await getBookingByIdOrCode(id, requester);
    return NextResponse.json({ booking }, { status: 200 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          ...(err.alternatives ? { alternatives: err.alternatives } : {}),
        },
        { status: err.statusCode }
      );
    }
    console.error("[api/bookings/[id]] GET failed:", err);
    return NextResponse.json({ error: "Failed to load booking." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rawBody = (await request.json().catch(() => null)) as
    (SubmitBookingIntakeInput & { guestEmail?: string }) | null;

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const requester = await resolveRequester(
    request,
    typeof rawBody.guestEmail === "string" ? rawBody.guestEmail : null
  );

  if (!requester.userId && !requester.email && !requester.role) {
    return NextResponse.json(
      { error: "Authentication or booking email is required." },
      { status: 401 }
    );
  }

  try {
    const booking = await submitBookingIntake(id, requester, rawBody);
    return NextResponse.json({ booking }, { status: 200 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          ...(err.alternatives ? { alternatives: err.alternatives } : {}),
        },
        { status: err.statusCode }
      );
    }
    console.error("[api/bookings/[id]] PATCH failed:", err);
    return NextResponse.json({ error: "Failed to update booking intake." }, { status: 500 });
  }
}
