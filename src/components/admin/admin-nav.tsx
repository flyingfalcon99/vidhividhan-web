"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  FileSpreadsheet,
  Headphones,
  LayoutDashboard,
  Link2,
  Package,
  ShoppingBag,
  Tag,
} from "lucide-react";
import type { UserRole } from "@/db/schema/auth";
import { cn } from "@/lib/utils";

interface AdminNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { href: "/admin", label: "Ops Overview", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Ritual Calendar", icon: CalendarDays },
  { href: "/admin/orders", label: "Orders & Dispatch", icon: ShoppingBag, adminOnly: true },
  { href: "/admin/catalog", label: "Catalog & Pricing", icon: Package, adminOnly: true },
  { href: "/admin/coupons", label: "Festival Coupons", icon: Tag, adminOnly: true },
  { href: "/admin/cms", label: "Blog & Festivals", icon: BookOpen, adminOnly: true },
  { href: "/admin/redirects", label: "SEO 301 Redirects", icon: Link2, adminOnly: true },
  { href: "/admin/reports", label: "GSTR-1 Reports", icon: FileSpreadsheet, adminOnly: true },
  { href: "/admin/support", label: "Support Queue", icon: Headphones, adminOnly: true },
];

export function AdminNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const isManagerOrAdmin = role === "admin" || role === "manager";
  const items = ADMIN_NAV_ITEMS.filter((item) => !item.adminOnly || isManagerOrAdmin);

  return (
    <nav aria-label="Admin navigation" className="flex flex-wrap gap-1.5 lg:flex-col">
      {items.map((item) => {
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-saffron text-white shadow-xs"
                : "text-ink-muted hover:bg-sand hover:text-ink"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
