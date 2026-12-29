import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Navbar } from "@/components/shared/navbar";
import { Footer } from "@/components/shared/footer";
import { ADMIN_PANEL_ROLES, hasRequiredRole, requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

interface AccountPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const [session, params] = await Promise.all([requireAuth("/login"), searchParams]);
  const role = (session.user as { role?: string }).role ?? "customer";
  const canAccessAdmin = hasRequiredRole(role, ADMIN_PANEL_ROLES);
  const showUnauthorizedAlert = params.error === "unauthorized";

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
        {showUnauthorizedAlert && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-950"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-saffron" />
              <div>
                <p className="font-semibold">Access Restricted</p>
                <p className="mt-0.5 text-xs text-amber-900/90">
                  Your current account role (<strong>{role}</strong>) does not have permission to
                  access the Operations Admin portal. Contact an administrator if you need elevated
                  access.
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
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand-border pb-6">
          <div>
            <Badge variant="trust" className="mb-2">
              Role: {role}
            </Badge>
            <h1 className="font-serif text-3xl font-bold text-ink">Namaste, {session.user.name}</h1>
            <p className="mt-1 text-sm text-ink-muted">{session.user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            {canAccessAdmin && (
              <Link
                href="/admin"
                className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink/90"
              >
                Open Admin Ops
              </Link>
            )}
            <SignOutButton />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Card>
            <CardTitle>Upcoming Pujas</CardTitle>
            <CardDescription className="mt-2">
              Your scheduled rituals, Sankalp confirmations, and livestream links will appear here
              (Phase 3).
            </CardDescription>
          </Card>
          <Card>
            <CardTitle>Orders &amp; GST Invoices</CardTitle>
            <CardDescription className="mt-2">
              Download Indian GST or international USD PDF receipts for every booking and shop order
              (Phase 3).
            </CardDescription>
          </Card>
          <Card>
            <CardTitle>Family &amp; Gotra Profiles</CardTitle>
            <CardDescription className="mt-2">
              Save family names, Gotra, and Nakshatra details for one-click ritual bookings (Phase
              4).
            </CardDescription>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
