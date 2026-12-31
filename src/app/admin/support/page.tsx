import { AdminSupportQueue } from "@/components/admin/support-queue";
import { requireAdminOrManager } from "@/modules/auth/rbac";
import { listAdminSupportTickets } from "@/modules/admin/support-admin.service";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  await requireAdminOrManager();
  const tickets = await listAdminSupportTickets({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">
          Support, Yatra Enquiries &amp; Privacy Queue
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Respond to devotee support requests, Tirth Yatra enquiries, and account deletion tickets.
        </p>
      </div>
      <AdminSupportQueue initialTickets={tickets} />
    </div>
  );
}
