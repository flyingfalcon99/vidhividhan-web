import { GstExportPanel } from "@/components/admin/gst-export-panel";
import { requireAdminOrManager } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  await requireAdminOrManager();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Monthly GSTR-1 Sales Register</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Export CA-ready monthly Indian GST &amp; zero-rated USD export invoice CSV files.
        </p>
      </div>
      <GstExportPanel />
    </div>
  );
}
