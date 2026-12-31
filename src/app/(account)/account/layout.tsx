import Image from "next/image";
import Link from "next/link";
import { AccountMobileBar } from "@/components/account/account-mobile-bar";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";
import { Badge } from "@/components/ui/badge";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import { ADMIN_PANEL_ROLES, hasRequiredRole, requireAuth } from "@/modules/auth/rbac";

export default async function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireAuth("/login");
  const role = (session.user as { role?: string }).role ?? "customer";
  const canAccessAdmin = hasRequiredRole(role, ADMIN_PANEL_ROLES);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-12 lg:pt-8">
        {/* My Vidhividhan Editorial Header Banner */}
        <section className="relative mb-6 overflow-hidden rounded-2xl border border-sand-border bg-surface shadow-xs">
          <div className="pointer-events-none absolute inset-0">
            <Image
              src={BRAND_ASSETS.myVidhividhanBanner}
              alt=""
              fill
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover object-right opacity-90"
              priority
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(253,248,240,0.97) 0%, rgba(253,248,240,0.92) 48%, rgba(253,248,240,0.28) 78%, rgba(253,248,240,0.08) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8 sm:py-8">
            <div className="max-w-xl">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <Badge variant="saffron">My Vidhividhan</Badge>
                <Badge variant="trust">Role: {role}</Badge>
              </div>
              <h1 className="font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Namaste, {session.user.name}
              </h1>
              <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                Your personal spiritual dashboard — pujas, astrology reports, orders, family &amp;
                privacy controls.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {canAccessAdmin ? (
                <Link
                  href="/admin"
                  className="rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-ink/90"
                >
                  Open Admin Ops
                </Link>
              ) : null}
              <SignOutButton />
            </div>
          </div>
        </section>

        {/* 3-Group Desktop Sidebar + Main Content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-24">
              <AccountSidebar />
            </div>
          </aside>

          <main className="min-w-0 lg:col-span-9">{children}</main>
        </div>
      </div>

      <AccountMobileBar userName={session.user.name} />
      <Footer />
    </div>
  );
}
