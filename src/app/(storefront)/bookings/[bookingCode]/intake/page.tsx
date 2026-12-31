import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BookingIntakeWizard } from "@/components/booking/booking-intake-wizard";
import { Badge } from "@/components/ui/badge";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sankalpProfile } from "@/db/schema/booking";
import { getServerSession } from "@/modules/auth/rbac";
import { getBookingByIdOrCode } from "@/modules/booking/booking.service";
import { listAvailableSlots } from "@/modules/booking/muhurat.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Complete Sankalp & Muhurat Intake",
};

interface PageProps {
  params: Promise<{ bookingCode: string }>;
}

export default async function BookingIntakePage({ params }: PageProps) {
  const { bookingCode } = await params;
  const session = await getServerSession();

  const requester = session
    ? {
        userId: session.user.id,
        email: session.user.email,
        role: (session.user as { role?: string }).role ?? "customer",
      }
    : {
        userId: null,
        email: null,
        role: "customer",
        allowGuestByCode: true,
      };

  let booking = null;
  try {
    booking = await getBookingByIdOrCode(bookingCode, requester);
  } catch {
    booking = null;
  }

  if (!booking) {
    notFound();
  }

  const [initialSlots, savedProfilesRows] = await Promise.all([
    listAvailableSlots({ archetype: booking.archetype }),
    session
      ? getDb().select().from(sankalpProfile).where(eq(sankalpProfile.userId, session.user.id))
      : Promise.resolve([]),
  ]);

  const savedProfiles = savedProfilesRows.map((p) => ({
    id: p.id,
    label: p.label,
    devoteeName: p.devoteeName,
    gotra: p.gotra,
    nakshatra: p.nakshatra,
    rashi: p.rashi,
    familyMembers: p.familyMembers,
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6">
        <Link
          href={`/booking/${booking.orderId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-saffron"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Order {booking.orderNumber}
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge variant="saffron">{booking.bookingCode}</Badge>
          <Badge variant="neutral">{booking.archetype.replace("_", " ")}</Badge>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-bold text-ink">{booking.itemTitle}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Choose your auspicious Muhurat slot and share your Sankalp, birth, or Vastu floorplan
          details.
        </p>
      </div>

      <BookingIntakeWizard
        booking={booking}
        initialSlots={initialSlots}
        savedProfiles={savedProfiles}
      />
    </div>
  );
}
