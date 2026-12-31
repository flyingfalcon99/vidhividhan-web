import { ReportsList } from "@/components/account/reports-list";
import { listUserEntitlements } from "@/modules/astrology/astrology-report.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function MyReportsPage() {
  const session = await requireAuth("/login");
  const entitlements = await listUserEntitlements(session.user.id);

  return <ReportsList entitlements={entitlements} />;
}
