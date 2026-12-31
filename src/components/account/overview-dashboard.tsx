"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Calendar,
  ChevronRight,
  FileText,
  Flame,
  MapPin,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  User,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import type { AccountOverviewDto } from "@/modules/account/account.types";

export interface OverviewDashboardProps {
  overview: AccountOverviewDto;
  userName?: string | null;
  remindersHref?: string;
}

function formatActivityDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function getStatusBadgeProps(status: string): {
  label: string;
  variant: "saffron" | "trust" | "neutral" | "dark";
} {
  const normalized = status.toUpperCase();
  if (
    normalized === "READY" ||
    normalized === "COMPLETED" ||
    normalized === "FULFILLED" ||
    normalized === "PAID" ||
    normalized === "SCHEDULED" ||
    normalized === "ASSIGNED"
  ) {
    const labelMap: Record<string, string> = {
      READY: "Ready to Download",
      COMPLETED: "Completed",
      FULFILLED: "Completed",
      PAID: "Confirmed",
      SCHEDULED: "Confirmed",
      ASSIGNED: "Pandit Assigned",
    };
    return { label: labelMap[normalized] ?? status, variant: "trust" };
  }

  if (
    normalized === "PENDING_INTAKE" ||
    normalized === "PENDING_GENERATION" ||
    normalized === "PROCESSING" ||
    normalized === "IN_PROGRESS"
  ) {
    const labelMap: Record<string, string> = {
      PENDING_INTAKE: "Intake Needed",
      PENDING_GENERATION: "Generating",
      PROCESSING: "Processing",
      IN_PROGRESS: "In Progress",
    };
    return { label: labelMap[normalized] ?? status, variant: "saffron" };
  }

  return { label: status.replace(/_/g, " "), variant: "neutral" };
}

export function OverviewDashboard({
  overview,
  userName,
  remindersHref = "/account/family#reminders",
}: OverviewDashboardProps) {
  const { kpis, profileCompletion, recentActivity, upcomingOccasions, activeRemindersCount } =
    overview;

  const kpiCards = [
    {
      label: "My Poojas",
      count: kpis.myPoojasCount,
      cta: "View Bookings",
      href: "/account/bookings",
      icon: Flame,
      iconBg: "bg-saffron-soft text-saffron",
    },
    {
      label: "Astrology Reports",
      count: kpis.astrologyReportsCount,
      cta: "View Reports",
      href: "/account/reports",
      icon: Star,
      iconBg: "bg-amber-50 text-gold",
    },
    {
      label: "Orders",
      count: kpis.ordersCount,
      cta: "View Orders",
      href: "/account/orders",
      icon: ShoppingBag,
      iconBg: "bg-saffron-soft text-saffron",
    },
    {
      label: "Family Profiles",
      count: kpis.familyProfilesCount,
      cta: "Manage Family",
      href: "/account/family",
      icon: Users,
      iconBg: "bg-amber-50 text-saffron",
    },
  ] as const;

  const profileCards = [
    {
      title: "Personal Profile",
      subtitle: "Your information and contact details",
      href: "/account/profile",
      icon: User,
      badge: { text: "Manage", variant: "neutral" as const },
    },
    {
      title: "Spiritual Profile",
      subtitle: "Gotra, Kuldevta, traditions & Sankalp defaults",
      href: "/account/spiritual-profile",
      icon: Flame,
      badge: profileCompletion.spiritualConfigured
        ? { text: "Configured", variant: "trust" as const }
        : { text: "Set up", variant: "saffron" as const },
    },
    {
      title: "Astrological Profile",
      subtitle: "Birth details, Kundli & chart preferences",
      href: "/account/astrological-profile",
      icon: Sun,
      badge: profileCompletion.astrologicalConfigured
        ? { text: "Configured", variant: "trust" as const }
        : { text: "Set up", variant: "saffron" as const },
    },
    {
      title: "My Family",
      subtitle: "Manage family members for 1-click Sankalp",
      href: "/account/family",
      icon: Users,
      badge:
        profileCompletion.familyCount > 0
          ? {
              text: `${profileCompletion.familyCount} saved`,
              variant: "trust" as const,
            }
          : { text: "Add member", variant: "saffron" as const },
    },
  ] as const;

  const quickActions = [
    {
      label: "Book a Pooja",
      href: "/pujas",
      icon: Flame,
    },
    {
      label: "Free Kundli Preview",
      href: "/astrology/preview",
      icon: Sparkles,
    },
    {
      label: "Manage Family",
      href: "/account/family",
      icon: Users,
    },
    {
      label: "Address Book",
      href: "/account/addresses",
      icon: MapPin,
    },
  ] as const;

  return (
    <div className="space-y-6">
      {userName ? (
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Namaste, {userName}!
          </h2>
          <p className="text-sm text-ink-muted">
            Manage your spiritual profiles, bookings, orders, family, and auspicious occasions — all
            in one place.
          </p>
        </div>
      ) : null}

      {/* 4 KPI Stat Cards */}
      <section aria-label="Account summary metrics">
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
          {kpiCards.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.label}
                href={kpi.href}
                className="group rounded-2xl border border-sand-border bg-surface p-4 shadow-xs transition-all hover:border-saffron/60 hover:shadow-sm sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink-muted sm:text-sm">{kpi.label}</p>
                    <p className="mt-0.5 font-serif text-2xl font-bold text-ink tabular-nums sm:text-3xl">
                      {kpi.count}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-saffron group-hover:underline">
                  <span>{kpi.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Your Profiles + Quick Actions & Address Book */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="p-5 sm:p-6 xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Your Profiles</CardTitle>
              <CardDescription className="mt-0.5">
                Keep your Gotra, birth chart, and family saved for effortless ritual booking.
              </CardDescription>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profileCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group flex items-start gap-3 rounded-xl border border-sand-border bg-canvas/70 p-3.5 transition-all hover:border-saffron/60 hover:bg-surface"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-saffron">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-ink group-hover:text-saffron">
                        {card.title}
                      </p>
                      <Badge variant={card.badge.variant} className="shrink-0 text-[10px]">
                        {card.badge.text}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{card.subtitle}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>

        <div className="flex flex-col gap-4 xl:col-span-5">
          <Card className="p-5 sm:p-6">
            <CardTitle>Quick Actions</CardTitle>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    href={action.href}
                    className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-sand-border bg-canvas/75 px-3 py-3.5 text-center transition-all hover:border-saffron hover:bg-saffron-soft/60"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface text-saffron shadow-2xs ring-1 ring-sand-border/80">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-semibold text-ink group-hover:text-saffron">
                      {action.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Card>

          <div className="relative overflow-hidden rounded-2xl border border-sand-border bg-gradient-to-br from-surface via-canvas to-saffron-soft/50 p-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-serif text-base font-bold text-ink">
                  Address Book &amp; GST Billing
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {profileCompletion.addressCount}{" "}
                  {profileCompletion.addressCount === 1 ? "delivery address" : "delivery addresses"}{" "}
                  · {profileCompletion.billingProfileCount} GST{" "}
                  {profileCompletion.billingProfileCount === 1 ? "profile" : "profiles"} saved
                </p>
                <Link
                  href="/account/addresses"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-saffron/35 bg-surface px-3.5 py-1.5 text-xs font-semibold text-saffron shadow-2xs transition-colors hover:bg-saffron hover:text-white"
                >
                  Manage Addresses
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-sand-border bg-surface">
                <Image
                  src={BRAND_ASSETS.prasadamGiftAccent}
                  alt="Prasadam and Samagri delivery"
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Activity & Upcoming Spiritual Occasions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Recent Activity</CardTitle>
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-saffron hover:underline"
            >
              View All
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {recentActivity.length > 0 ? (
            <ul className="mt-4 divide-y divide-sand">
              {recentActivity.map((item) => {
                const statusBadge = getStatusBadgeProps(item.status);
                const Icon =
                  item.kind === "BOOKING"
                    ? Calendar
                    : item.kind === "REPORT"
                      ? FileText
                      : ShoppingBag;

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="group flex items-center justify-between gap-3 py-3 transition-colors hover:bg-canvas/60 -mx-2 rounded-lg px-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-saffron-soft/80 text-saffron">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink group-hover:text-saffron">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-ink-muted">
                            {item.subtitle} · {formatActivityDate(item.timestamp)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant={statusBadge.variant} className="text-[11px]">
                          {statusBadge.label}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-ink-muted/70 transition-transform group-hover:translate-x-0.5 group-hover:text-saffron" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-sand-border bg-canvas/60 p-5 text-center">
              <p className="text-sm font-semibold text-ink">No recent activity yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                Book an online Pooja, generate a Vedic astrology report, or order temple-grade
                Samagri to see updates here.
              </p>
              <Link
                href="/pujas"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-saffron px-3.5 py-2 text-xs font-semibold text-white hover:bg-saffron-hover"
              >
                Explore Online Poojas
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </Card>

        {/* Upcoming Spiritual Occasions */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Upcoming Spiritual Occasions</CardTitle>
            <Link
              href={remindersHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-saffron hover:underline"
            >
              Manage Reminders
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <ul className="mt-4 divide-y divide-sand">
            {upcomingOccasions.slice(0, 4).map((occ) => (
              <li
                key={occ.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-saffron-soft text-saffron">
                    {occ.source === "LIFE_EVENT" ? (
                      <Bell className="h-4 w-4" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-ink">{occ.title}</p>
                      {occ.source === "LIFE_EVENT" ? (
                        <Badge variant="trust" className="text-[10px]">
                          Personal
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs font-medium text-saffron">{occ.dateLabel}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">{occ.description}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={occ.pujaHref}
                    className="rounded-lg border border-saffron/40 bg-surface px-3 py-1.5 text-xs font-semibold text-saffron transition-colors hover:bg-saffron hover:text-white"
                  >
                    Book Pooja
                  </Link>
                  {occ.source === "FESTIVAL" ? (
                    <Link
                      href={remindersHref}
                      className="rounded-lg border border-sand-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-saffron/50 hover:text-ink"
                    >
                      Set Reminder
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Important Life Events & Reminders Banner */}
      <section className="overflow-hidden rounded-2xl border border-sand-border bg-gradient-to-r from-[#fff6e8] via-surface to-saffron-soft/70 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-sand-border bg-surface">
              <Image
                src={BRAND_ASSETS.diyaMarigoldAccent}
                alt="Sacred diya and marigold flowers"
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-lg font-bold text-ink">
                  Important Life Events &amp; Reminders
                </h3>
                <Badge variant={activeRemindersCount > 0 ? "trust" : "saffron"}>
                  {activeRemindersCount} {activeRemindersCount === 1 ? "active" : "active"}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                Birthdays, marriage anniversaries, Shraddha Tithi, and personal spiritual occasions.
              </p>
            </div>
          </div>

          <Link
            href={remindersHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-saffron/40 bg-surface px-4 py-2 text-xs font-semibold text-saffron shadow-2xs transition-colors hover:bg-saffron hover:text-white sm:text-sm"
          >
            Manage Occasions
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
