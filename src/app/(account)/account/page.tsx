import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { OverviewDashboard } from "@/components/account/overview-dashboard";
import { getAccountOverview } from "@/modules/account/account-overview.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

interface AccountPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function AccountOverviewPage({ searchParams }: AccountPageProps) {
  const [session, params] = await Promise.all([requireAuth("/login"), searchParams]);
  const role = (session.user as { role?: string }).role ?? "customer";
  const showUnauthorizedAlert = params.error === "unauthorized";
  const overview = await getAccountOverview(session.user.id);

  return (
    <div className="space-y-6">
      {showUnauthorizedAlert ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-950"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-saffron" />
            <div>
              <p className="font-semibold">Access Restricted</p>
              <p className="mt-0.5 text-xs text-amber-900/90">
                Your current account role (<strong>{role}</strong>) does not have permission to
                access that Operations Admin route.
              </p>
            </div>
          </div>
          <Link
            href="/account"
            className="shrink-0 text-xs font-semibold text-saffron hover:underline"
          >
            Dismiss
          </Link>
        </div>
      ) : null}

      <OverviewDashboard
        overview={overview}
        userName={session.user.name}
        remindersHref="/account/family#reminders"
      />
    </div>
  );
}
