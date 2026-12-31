import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { AdminNav } from "@/components/admin/admin-nav";
import type { UserRole } from "@/db/schema/auth";
import { requireStaffPortal } from "@/modules/auth/rbac";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireStaffPortal();
  const role = ((session.user as { role?: string }).role ?? "admin") as UserRole;

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-sand-border bg-[#3b150d] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="font-serif text-lg font-bold tracking-tight text-white">
              Vidhividhan Ops
            </Link>
            <Badge variant="saffron" className="border-gold/40 bg-gold/20 text-amber-200">
              {role.toUpperCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/" className="text-amber-100/80 transition-colors hover:text-white">
              Storefront
            </Link>
            <Link href="/account" className="text-amber-100/80 transition-colors hover:text-white">
              My Vidhividhan
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12">
        <aside className="lg:col-span-3 xl:col-span-2">
          <div className="rounded-2xl border border-sand-border bg-surface p-3 shadow-xs lg:sticky lg:top-24">
            <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
              Operations Console
            </p>
            <AdminNav role={role} />
          </div>
        </aside>

        <main className="min-w-0 lg:col-span-9 xl:col-span-10">{children}</main>
      </div>
    </div>
  );
}
