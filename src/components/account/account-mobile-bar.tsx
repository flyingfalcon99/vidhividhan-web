"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  Flame,
  Home,
  LogOut,
  MoreHorizontal,
  ShoppingBag,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authClient } from "@/modules/auth/auth-client";
import { ACCOUNT_NAV_GROUPS, isAccountNavItemActive } from "./account-sidebar";

interface MobileTabItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

const MOBILE_PRIMARY_TABS: readonly MobileTabItem[] = [
  { label: "Overview", href: "/account", icon: Home, exact: true },
  { label: "Poojas", href: "/account/bookings", icon: Flame },
  { label: "Orders", href: "/account/orders", icon: ShoppingBag },
  { label: "Reports", href: "/account/reports", icon: FileText },
];

export interface AccountMobileBarProps {
  userName?: string | null;
  userEmail?: string | null;
  unreadNotificationsCount?: number;
}

export function AccountMobileBar({
  userName,
  userEmail,
  unreadNotificationsCount = 0,
}: AccountMobileBarProps) {
  const pathname = usePathname() ?? "/account";
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  // Close drawer on route change
  React.useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Close on Escape
  React.useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const isPrimaryTabActive = MOBILE_PRIMARY_TABS.some((tab) =>
    tab.exact ? pathname === tab.href : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
  );
  const isMoreActive = drawerOpen || (!isPrimaryTabActive && pathname.startsWith("/account"));

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      setDrawerOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {/* Footer / bottom content clearance spacer on mobile viewports */}
      <div className="h-20 lg:hidden" aria-hidden="true" />

      {/* Slide-up "More" Navigation Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="My Vidhividhan Menu"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
          />

          <div className="fixed inset-x-0 bottom-0 z-10 flex max-h-[85vh] flex-col rounded-t-3xl border-t border-sand-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand-border/80 px-5 py-4">
              <div className="min-w-0">
                <p className="font-serif text-lg font-bold text-ink">My Vidhividhan</p>
                {userName ? (
                  <p className="truncate text-xs text-ink-muted">
                    {userName}
                    {userEmail ? ` · ${userEmail}` : ""}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-sand-border bg-canvas text-ink hover:border-saffron hover:text-saffron"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
              <div className="space-y-5">
                {ACCOUNT_NAV_GROUPS.map((group) => (
                  <div key={group.heading}>
                    <p className="mb-2 px-2 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
                      {group.heading}
                    </p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {group.items.map((item) => {
                        const active = isAccountNavItemActive(pathname, item);
                        const Icon = item.icon;
                        const showNotifBadge =
                          item.href === "/account/notifications" && unreadNotificationsCount > 0;

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setDrawerOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                              active
                                ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                                : "bg-canvas/70 text-ink hover:bg-saffron-soft"
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  active ? "text-white" : "text-saffron"
                                )}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {item.soon ? (
                              <span
                                className={cn(
                                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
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
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-sand-border pt-4">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  {signingOut ? "Signing out…" : "Sign Out of My Vidhividhan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Fixed Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="Mobile Account Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-border bg-surface/95 shadow-[0_-4px_16px_rgba(74,28,18,0.06)] backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {MOBILE_PRIMARY_TABS.map((tab) => {
            const active = tab.exact
              ? pathname === tab.href
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const Icon = tab.icon;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors",
                  active ? "text-saffron" : "text-ink-muted hover:text-ink"
                )}
              >
                <Icon
                  className={cn("h-5 w-5", active ? "text-saffron" : "text-ink-muted")}
                  strokeWidth={active ? 2.25 : 1.85}
                />
                <span>{tab.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors",
              isMoreActive ? "text-saffron" : "text-ink-muted hover:text-ink"
            )}
          >
            <MoreHorizontal
              className={cn("h-5 w-5", isMoreActive ? "text-saffron" : "text-ink-muted")}
              strokeWidth={isMoreActive ? 2.25 : 1.85}
            />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
