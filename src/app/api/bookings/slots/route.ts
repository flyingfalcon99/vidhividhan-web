import { NextRequest, NextResponse } from "next/server";
import { BOOKING_ARCHETYPES, type BookingArchetype } from "@/modules/booking/booking.types";
import { BookingError, listAvailableSlots } from "@/modules/booking/muhurat.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawArchetype = searchParams.get("archetype")?.trim();
  const fromDate = searchParams.get("from")?.trim() || undefined;
  const toDate = searchParams.get("to")?.trim() || undefined;

  let archetype: BookingArchetype | undefined;
  if (rawArchetype) {
    if (!(BOOKING_ARCHETYPES as readonly string[]).includes(rawArchetype)) {
      return NextResponse.json(
        {
          error: `Invalid archetype. Expected one of: ${BOOKING_ARCHETYPES.join(", ")}.`,
          code: "INVALID_ARCHETYPE",
        },
        { status: 400 }
      );
    }
    archetype = rawArchetype as BookingArchetype;
  }

  try {
    const slots = await listAvailableSlots({ archetype, fromDate, toDate });
    return NextResponse.json({ slots }, { status: 200 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/bookings/slots] Failed to list available slots:", err);
    return NextResponse.json({ error: "Failed to load available Muhurat slots." }, { status: 500 });
  }
}
