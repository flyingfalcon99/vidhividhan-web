import Link from "next/link";
import { ArrowRight, Heart, Receipt, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Navbar } from "@/components/shared/navbar";
import { Footer } from "@/components/shared/footer";
import { ADMIN_PANEL_ROLES, hasRequiredRole, requireAuth } from "@/modules/auth/rbac";
import { formatCurrencyMinorUnits, getCatalogItemHref } from "@/modules/catalog/catalog.types";
import { listUserWishlist } from "@/modules/cart/wishlist.service";
import { listUserOrders } from "@/modules/checkout/checkout.service";

export const dynamic = "force-dynamic";

interface AccountPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const [session, params] = await Promise.all([requireAuth("/login"), searchParams]);
  const role = (session.user as { role?: string }).role ?? "customer";
  const canAccessAdmin = hasRequiredRole(role, ADMIN_PANEL_ROLES);
  const showUnauthorizedAlert = params.error === "unauthorized";

  const [orders, wishlist] = await Promise.all([
    listUserOrders(session.user.id),
    listUserWishlist(session.user.id),
  ]);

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

        {/* Live Orders & Saved Wishlist */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-saffron" />
                Recent Orders &amp; Bookings
              </CardTitle>
              <Badge variant="neutral">{orders.length}</Badge>
            </div>
            {orders.length > 0 ? (
              <ul className="mt-4 divide-y divide-sand text-sm">
                {orders.slice(0, 5).map((ord) => (
                  <li key={ord.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link
                        href={`/booking/${ord.id}`}
                        className="font-semibold text-ink hover:text-saffron"
                      >
                        {ord.orderNumber}
                      </Link>
                      <p className="text-xs text-ink-muted">
                        {ord.items.length} {ord.items.length === 1 ? "item" : "items"} ·{" "}
                        {ord.status}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-ink tabular-nums">
                        {formatCurrencyMinorUnits(ord.totalMinor, ord.currency)}
                      </div>
                      <Link
                        href={`/booking/${ord.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-saffron hover:underline"
                      >
                        Receipt <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <CardDescription className="mt-3">
                No orders yet. Explore{" "}
                <Link href="/pujas" className="font-semibold text-saffron hover:underline">
                  Online Poojas
                </Link>{" "}
                or the{" "}
                <Link href="/shop" className="font-semibold text-saffron hover:underline">
                  Samagri Shop
                </Link>{" "}
                to make your first booking.
              </CardDescription>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-saffron" />
                Saved Wishlist
              </CardTitle>
              <Badge variant="neutral">{wishlist.length}</Badge>
            </div>
            {wishlist.length > 0 ? (
              <ul className="mt-4 divide-y divide-sand text-sm">
                {wishlist.slice(0, 6).map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link
                        href={getCatalogItemHref(w.archetype, w.slug)}
                        className="font-semibold text-ink hover:text-saffron"
                      >
                        {w.title}
                      </Link>
                      <p className="text-xs text-ink-muted">{w.categoryName}</p>
                    </div>
                    <Link
                      href={getCatalogItemHref(w.archetype, w.slug)}
                      className="shrink-0 text-xs font-semibold text-saffron hover:underline"
                    >
                      View &rarr;
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <CardDescription className="mt-3">
                Tap the heart icon on any puja, consultation, or samagri item to save it here for
                quick booking later.
              </CardDescription>
            )}
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Card>
            <CardTitle>Sankalp &amp; Muhurat Calendar (Phase 3)</CardTitle>
            <CardDescription className="mt-2">
              Scheduled rituals, Sankalp Gotra confirmations, and livestream links will appear here
              in Phase 3.
            </CardDescription>
          </Card>
          <Card>
            <CardTitle>Family &amp; Gotra Profiles (Phase 4)</CardTitle>
            <CardDescription className="mt-2">
              Save family names, Gotra, and Nakshatra details for one-click repeat ritual bookings.
            </CardDescription>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
