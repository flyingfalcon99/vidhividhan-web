import { BookingsList } from "@/components/account/bookings-list";
import { requireAuth } from "@/modules/auth/rbac";
import { listUserBookings } from "@/modules/booking/booking.service";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const session = await requireAuth("/login");
  const bookings = await listUserBookings(session.user.id);

  return <BookingsList bookings={bookings} />;
}
