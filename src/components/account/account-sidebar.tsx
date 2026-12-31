"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Compass,
  FileText,
  Flame,
  Heart,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authClient } from "@/modules/auth/auth-client";

export interface AccountNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  soon?: boolean;
  exact?: boolean;
}

export interface AccountNavGroup {
  heading: string;
  items: readonly AccountNavItem[];
}

export const ACCOUNT_NAV_GROUPS: readonly AccountNavGroup[] = [
  {
    heading: "MY ACCOUNT",
    items: [
      { label: "Overview", href: "/account", icon: Home, exact: true },
      { label: "Personal Profile", href: "/account/profile", icon: User },
      { label: "Spiritual Profile", href: "/account/spiritual-profile", icon: Sparkles },
      { label: "Astrological Profile", href: "/account/astrological-profile", icon: Sun },
      { label: "My Family", href: "/account/family", icon: Users },
      { label: "Address Book", href: "/account/addresses", icon: MapPin },
    ],
  },
  {
    heading: "MY ACTIVITIES",
    items: [
      { label: "My Poojas", href: "/account/bookings", icon: Flame },
      { label: "My Reports", href: "/account/reports", icon: FileText },
      { label: "My Orders", href: "/account/orders", icon: ShoppingBag },
      { label: "My Yatras", href: "/account/yatras", icon: Compass, soon: true },
      { label: "My Wishlist", href: "/account/wishlist", icon: Heart },
    ],
  },
  {
    heading: "PREFERENCES & SECURITY",
    items: [
      { label: "Notifications", href: "/account/notifications", icon: Bell },
      { label: "Login & Security", href: "/account/security", icon: Lock },
      { label: "Privacy & Consent", href: "/account/privacy", icon: ShieldCheck },
      { label: "Help & Support", href: "/account/support", icon: HelpCircle },
    ],
  },
] as const;

export function isAccountNavItemActive(pathname: string, item: AccountNavItem): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return "VV";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : (parts[0]?.[1] ?? "");
  return `${first}${second}`.toUpperCase() || "VV";
}

export interface AccountSidebarProps {
  userName?: string | null;
  userEmail?: string | null;
  memberSince?: string | null;
  unreadNotificationsCount?: number;
  className?: string;
}

export function AccountSidebar({
  userName,
  userEmail,
  memberSince,
  unreadNotificationsCount = 0,
  className,
}: AccountSidebarProps) {
  const pathname = usePathname() ?? "/account";
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <aside
      aria-label="My Vidhividhan Navigation"
      className={cn(
        "hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col rounded-2xl border border-sand-border bg-surface/95 p-4 shadow-xs",
        className
      )}
    >
      {userName ? (
        <div className="mb-4 flex items-center gap-3 border-b border-sand-border/80 pb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e07a24] to-saffron text-sm font-bold text-white shadow-xs">
            {getInitials(userName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{userName}</p>
            {memberSince ? (
              <p className="truncate text-xs text-ink-muted">Member since {memberSince}</p>
            ) : userEmail ? (
              <p className="truncate text-xs text-ink-muted">{userEmail}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <nav className="flex-1 space-y-5">
        {ACCOUNT_NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
              {group.heading}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isAccountNavItemActive(pathname, item);
                const Icon = item.icon;
                const showNotifBadge =
                  item.href === "/account/notifications" && unreadNotificationsCount > 0;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                        active
                          ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                          : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            active ? "text-white" : "text-saffron/85 group-hover:text-saffron"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>

                      {item.soon ? (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase",
                            active
                              ? "bg-white/20 text-white"
                              : "border border-gold/30 bg-saffron-soft text-saffron"
                          )}
                        >
                          Soon
                        </span>
                      ) : showNotifBadge ? (
                        <span
                          className={cn(
                            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
                            active ? "bg-white text-saffron" : "bg-saffron text-white"
                          )}
                        >
                          {unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-5 border-t border-sand-border/80 pt-3">
        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{signingOut ? "Signing out…" : "Logout"}</span>
        </button>
      </div>
    </aside>
  );
}
