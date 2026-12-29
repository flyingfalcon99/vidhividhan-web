import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ADMIN_PANEL_ROLES, requireRole } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

/**
 * Day-1 Guardrail #4:
 * Operations Admin lives under `/admin`, keeping `/cms` cleanly reserved
 * for Payload CMS 3.0 if/when upgrading to Option E (Hybrid A + B).
 */
export default async function AdminDashboardPage() {
  const session = await requireRole(ADMIN_PANEL_ROLES);
  const role = (session.user as { role?: string }).role ?? "admin";

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-sand-border bg-ink text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-serif text-lg font-bold text-white">
              Vidhividhan Ops
            </Link>
            <Badge variant="saffron" className="border-gold/40 bg-gold/20 text-amber-200">
              {role.toUpperCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/account" className="text-xs text-slate-300 hover:text-white">
              Devotee View
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl font-bold text-ink">Operations Control Center</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Signed in as {session.user.email}. RBAC guard verified.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardTitle>Catalog &amp; Pricing</CardTitle>
            <CardDescription className="mt-2">
              Manage Pujas, Consultations, Samagri SKUs &amp; USD overrides (Phase 1 / 4).
            </CardDescription>
          </Card>
          <Card>
            <CardTitle>Ritual Calendar</CardTitle>
            <CardDescription className="mt-2">
              Assign Pandits &amp; Astrologers, attach livestream links &amp; completion media
              (Phase 3 / 4).
            </CardDescription>
          </Card>
          <Card>
            <CardTitle>Orders &amp; GST Ledger</CardTitle>
            <CardDescription className="mt-2">
              Track Razorpay captures, refunds &amp; monthly CA GST CSV exports (Phase 3 / 4).
            </CardDescription>
          </Card>
          <Card>
            <CardTitle>Media &amp; R2 Storage</CardTitle>
            <CardDescription className="mt-2">
              Presigned Cloudflare R2 upload endpoint active at <code>/api/media/presign</code>.
            </CardDescription>
          </Card>
        </div>
      </main>
    </div>
  );
}
