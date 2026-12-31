import { RitualCalendar } from "@/components/admin/ritual-calendar";
import type { UserRole } from "@/db/schema/auth";
import { requireStaffPortal } from "@/modules/auth/rbac";
import {
  listRitualOpsBookings,
  listStaffAssignableUsers,
} from "@/modules/admin/ritual-ops.service";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const session = await requireStaffPortal();
  const role = ((session.user as { role?: string }).role ?? "pandit") as UserRole;

  const [bookings, staff] = await Promise.all([
    listRitualOpsBookings({ userId: session.user.id, role }),
    listStaffAssignableUsers(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Ritual Calendar &amp; Operations</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage Muhurat schedules, Pandit/Astrologer assignments, livestream links, and completion
          deliverables.
        </p>
      </div>
      <RitualCalendar
        initialBookings={bookings}
        initialStaff={staff}
        actorRole={role}
        actorUserId={session.user.id}
      />
    </div>
  );
}
