import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/rbac";
import { BookingError, listUserBookings } from "@/modules/booking/booking.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const bookings = await listUserBookings(session.user.id);
    return NextResponse.json({ bookings }, { status: 200 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/bookings] Failed to list user bookings:", err);
    return NextResponse.json({ error: "Failed to load bookings." }, { status: 500 });
  }
}
