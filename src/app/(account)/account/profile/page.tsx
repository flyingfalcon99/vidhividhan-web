import Link from "next/link";
import { ArrowRight, Mail, ShieldCheck, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function PersonalProfilePage() {
  const session = await requireAuth("/login");
  const role = (session.user as { role?: string }).role ?? "customer";

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-saffron-soft text-saffron">
            <User className="h-5 w-5" />
          </span>
          <div>
            <CardTitle>Personal Profile</CardTitle>
            <CardDescription className="mt-1">
              Core identity details synced with your Vidhividhan sign-in account.
            </CardDescription>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-sand-border pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Full Name
            </dt>
            <dd className="mt-1 font-semibold text-ink">{session.user.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Email Address
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 font-medium text-ink">
              <Mail className="h-3.5 w-3.5 text-saffron" />
              {session.user.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Account Role
            </dt>
            <dd className="mt-1">
              <Badge variant="trust">{role}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Verification
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-trust">
              <ShieldCheck className="h-4 w-4" />
              {session.user.emailVerified ? "Verified Email" : "Active Account"}
            </dd>
          </div>
        </dl>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link href="/account/spiritual-profile" className="group">
          <Card className="h-full transition-colors group-hover:border-saffron/50">
            <div className="flex items-center justify-between">
              <CardTitle>Spiritual Profile</CardTitle>
              <ArrowRight className="h-4 w-4 text-saffron" />
            </div>
            <CardDescription className="mt-1.5">
              Save Gotra, Kuldevta, Ishta Devta &amp; Sankalp preferences for 1-click bookings.
            </CardDescription>
          </Card>
        </Link>
        <Link href="/account/astrological-profile" className="group">
          <Card className="h-full transition-colors group-hover:border-saffron/50">
            <div className="flex items-center justify-between">
              <CardTitle>Astrological Profile</CardTitle>
              <ArrowRight className="h-4 w-4 text-saffron" />
            </div>
            <CardDescription className="mt-1.5">
              Store birth date, time, place &amp; North/South Indian chart preference.
            </CardDescription>
          </Card>
        </Link>
      </div>
    </div>
  );
}
