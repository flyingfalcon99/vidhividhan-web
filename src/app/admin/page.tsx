import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  FileSpreadsheet,
  Headphones,
  IndianRupee,
  Package,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { UserRole } from "@/db/schema/auth";
import { isAdminOrManager, requireStaffPortal } from "@/modules/auth/rbac";
import { getAdminDashboardKpis } from "@/modules/admin/order-admin.service";
import { formatCurrencyMinorUnits } from "@/modules/catalog/catalog.types";

export const dynamic = "force-dynamic";

/**
 * Day-1 Guardrail #4:
 * Operations Admin lives under `/admin`, keeping `/cms` cleanly reserved
 * for Payload CMS 3.0 if/when upgrading to Option E (Hybrid A + B).
 */
export default async function AdminDashboardPage() {
  const session = await requireStaffPortal();
  const role = ((session.user as { role?: string }).role ?? "admin") as UserRole;
  const fullAdmin = isAdminOrManager(role);
  const kpis = fullAdmin ? await getAdminDashboardKpis() : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand-border pb-5">
        <div>
          <Badge variant="saffron" className="mb-2">
            Role: {role}
          </Badge>
          <h1 className="font-serif text-3xl font-bold text-ink">Operations Control Center</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Signed in as <strong>{session.user.email}</strong>.
          </p>
        </div>
      </div>

      {kpis ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
              <span>Today&apos;s Rituals (IST)</span>
              <CalendarDays className="h-4 w-4 text-saffron" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-ink">{kpis.todaysRitualsCount}</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
              <span>Pending Dispatches</span>
              <Truck className="h-4 w-4 text-saffron" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-ink">
              {kpis.pendingFulfillmentsCount}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
              <span>Open Support Tickets</span>
              <Headphones className="h-4 w-4 text-saffron" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-ink">
              {kpis.openSupportTicketsCount}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
              <span>MTD Captured Revenue</span>
              <IndianRupee className="h-4 w-4 text-teal-trust" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-ink tabular-nums">
              {formatCurrencyMinorUnits(kpis.mtdRevenueInrMinor, "INR")}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              + {formatCurrencyMinorUnits(kpis.mtdRevenueUsdMinor, "USD")} USD (
              {kpis.totalOrdersCount} orders)
            </p>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/admin/bookings" className="group">
          <Card className="h-full transition-colors group-hover:border-saffron/50">
            <div className="flex items-center justify-between">
              <CardTitle>Ritual Calendar &amp; Deliverables</CardTitle>
              <ArrowRight className="h-4 w-4 text-saffron transition-transform group-hover:translate-x-0.5" />
            </div>
            <CardDescription className="mt-2">
              {fullAdmin
                ? "Assign Pandits & Astrologers, manage Muhurat schedules, livestream URLs, and completion media."
                : "View your assigned Pujas & consultations, update status, and upload devotee completion media."}
            </CardDescription>
          </Card>
        </Link>

        {fullAdmin ? (
          <>
            <Link href="/admin/orders" className="group">
              <Card className="h-full transition-colors group-hover:border-saffron/50">
                <div className="flex items-center justify-between">
                  <CardTitle>Orders &amp; Dispatch</CardTitle>
                  <ArrowRight className="h-4 w-4 text-saffron transition-transform group-hover:translate-x-0.5" />
                </div>
                <CardDescription className="mt-2">
                  Manage physical Samagri shipments &amp; Puja Prasadam dispatches with tracking
                  emails.
                </CardDescription>
              </Card>
            </Link>

            <Link href="/admin/catalog" className="group">
              <Card className="h-full transition-colors group-hover:border-saffron/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-saffron" />
                    Catalog &amp; Pricing
                  </CardTitle>
                  <ArrowRight className="h-4 w-4 text-saffron transition-transform group-hover:translate-x-0.5" />
                </div>
                <CardDescription className="mt-2">
                  Create/edit Pujas, Consultations, Samagri SKUs, USD overrides &amp; approve
                  Astrology Reports.
                </CardDescription>
              </Card>
            </Link>

            <Link href="/admin/coupons" className="group">
              <Card className="h-full transition-colors group-hover:border-saffron/50">
                <div className="flex items-center justify-between">
                  <CardTitle>Festival Coupons</CardTitle>
                  <ArrowRight className="h-4 w-4 text-saffron transition-transform group-hover:translate-x-0.5" />
                </div>
                <CardDescription className="mt-2">
                  Manage percentage and flat-INR campaign promo codes with redemption limits.
                </CardDescription>
              </Card>
            </Link>

            <Link href="/admin/reports" className="group">
              <Card className="h-full transition-colors group-hover:border-saffron/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-saffron" />
                    Monthly GSTR-1 Export
                  </CardTitle>
                  <ArrowRight className="h-4 w-4 text-saffron transition-transform group-hover:translate-x-0.5" />
                </div>
                <CardDescription className="mt-2">
                  Download CA-ready monthly GST sales register CSV with B2B GSTIN &amp; HSN/SAC
                  columns.
                </CardDescription>
              </Card>
            </Link>

            <Link href="/admin/support" className="group">
              <Card className="h-full transition-colors group-hover:border-saffron/50">
                <div className="flex items-center justify-between">
                  <CardTitle>Support &amp; Privacy Queue</CardTitle>
                  <ArrowRight className="h-4 w-4 text-saffron transition-transform group-hover:translate-x-0.5" />
                </div>
                <CardDescription className="mt-2">
                  Triage devotee support tickets, Tirth Yatra enquiries, and GDPR/privacy deletion
                  requests.
                </CardDescription>
              </Card>
            </Link>
          </>
        ) : null}
      </div>
    </div>
  );
}
