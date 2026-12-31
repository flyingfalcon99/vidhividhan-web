"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  Flame,
  PlayCircle,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { RitualBookingDto, RitualBookingStatus } from "@/modules/booking/booking.types";

export interface BookingsListProps {
  bookings: RitualBookingDto[];
}

type BookingFilter = "ALL" | "ACTION_NEEDED" | "UPCOMING" | "COMPLETED";

function getBookingStatusDisplay(status: RitualBookingStatus): {
  label: string;
  variant: "saffron" | "trust" | "neutral" | "dark";
} {
  switch (status) {
    case "PENDING_INTAKE":
      return { label: "Intake Required", variant: "saffron" };
    case "SCHEDULED":
      return { label: "Scheduled", variant: "trust" };
    case "ASSIGNED":
      return { label: "Pandit Assigned", variant: "trust" };
    case "IN_PROGRESS":
      return { label: "In Progress", variant: "saffron" };
    case "COMPLETED":
      return { label: "Completed", variant: "trust" };
    case "RESCHEDULED":
      return { label: "Rescheduled", variant: "neutral" };
    case "CANCELLED":
      return { label: "Cancelled", variant: "neutral" };
  }
}

function formatSlotDate(slotDate: string): string {
  try {
    const [y, m, d] = slotDate.split("-").map(Number);
    if (!y || !m || !d) return slotDate;
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return slotDate;
  }
}

export function BookingsList({ bookings }: BookingsListProps) {
  const [filter, setFilter] = React.useState<BookingFilter>("ALL");

  const filtered = React.useMemo(() => {
    switch (filter) {
      case "ACTION_NEEDED":
        return bookings.filter((b) => b.status === "PENDING_INTAKE");
      case "UPCOMING":
        return bookings.filter((b) =>
          ["SCHEDULED", "ASSIGNED", "IN_PROGRESS", "RESCHEDULED"].includes(b.status)
        );
      case "COMPLETED":
        return bookings.filter((b) => b.status === "COMPLETED" || b.status === "CANCELLED");
      case "ALL":
      default:
        return bookings;
    }
  }, [bookings, filter]);

  const filterTabs: Array<{ id: BookingFilter; label: string; count: number }> = [
    { id: "ALL", label: "All Bookings", count: bookings.length },
    {
      id: "ACTION_NEEDED",
      label: "Intake Needed",
      count: bookings.filter((b) => b.status === "PENDING_INTAKE").length,
    },
    {
      id: "UPCOMING",
      label: "Upcoming",
      count: bookings.filter((b) =>
        ["SCHEDULED", "ASSIGNED", "IN_PROGRESS", "RESCHEDULED"].includes(b.status)
      ).length,
    },
    {
      id: "COMPLETED",
      label: "Past",
      count: bookings.filter((b) => b.status === "COMPLETED" || b.status === "CANCELLED").length,
    },
  ];

  if (bookings.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron-soft text-saffron">
          <Flame className="h-6 w-6" />
        </div>
        <CardTitle className="mt-4">No Pooja or Consultation Bookings Yet</CardTitle>
        <CardDescription className="mx-auto mt-1.5 max-w-md">
          Once you book an online Pooja, Homam, or Vedic Consultation, your Muhurat slot, Sankalp
          confirmation, and temple livestream link will appear here.
        </CardDescription>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/pujas"
            className="inline-flex items-center gap-1.5 rounded-lg bg-saffron px-4 py-2.5 text-sm font-semibold text-white hover:bg-saffron-hover"
          >
            Browse Online Poojas
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/consultations"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-saffron hover:text-saffron"
          >
            Book a Consultation
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-saffron text-white shadow-2xs"
                  : "border border-sand-border bg-surface text-ink-muted hover:border-saffron/50 hover:text-ink"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                  active ? "bg-white/20 text-white" : "bg-sand text-ink-muted"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-semibold text-ink">No bookings in this view.</p>
          <p className="mt-1 text-xs text-ink-muted">
            Switch filters above to see your other bookings.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const statusInfo = getBookingStatusDisplay(booking.status);
            const isEditable = booking.status !== "COMPLETED" && booking.status !== "CANCELLED";
            const needsIntake = booking.status === "PENDING_INTAKE";
            const intakeHref = `/bookings/${encodeURIComponent(booking.bookingCode)}`;

            return (
              <Card key={booking.id} className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      <Badge variant="neutral">
                        {booking.archetype === "PUJA_RITUAL" ? "Vedic Pooja" : "Consultation"}
                      </Badge>
                      <span className="font-mono text-xs font-semibold text-ink-muted">
                        {booking.bookingCode}
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-bold text-ink sm:text-xl">
                      {booking.itemTitle}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {booking.variantName} · Order #{booking.orderNumber}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {booking.livestreamUrl ? (
                      <a
                        href={booking.livestreamUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-trust px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-teal-trust/90"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join Livestream
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}

                    {booking.recordingUrl ? (
                      <a
                        href={booking.recordingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-border bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:border-saffron hover:text-saffron"
                      >
                        <PlayCircle className="h-3.5 w-3.5 text-saffron" />
                        Recording
                      </a>
                    ) : null}

                    <Link
                      href={intakeHref}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                        needsIntake
                          ? "bg-saffron text-white shadow-xs hover:bg-saffron-hover"
                          : "border border-saffron/40 bg-surface text-saffron hover:bg-saffron hover:text-white"
                      }`}
                    >
                      {needsIntake
                        ? "Complete Intake"
                        : isEditable
                          ? "Update Intake"
                          : "View Booking"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Muhurat & Sankalp Summary Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-sand-border/80 bg-canvas/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink uppercase">
                      <Calendar className="h-3.5 w-3.5 text-saffron" />
                      Muhurat &amp; Schedule
                    </div>
                    {booking.muhuratSlot ? (
                      <div className="mt-1.5 space-y-0.5 text-xs text-ink">
                        <p className="font-semibold">
                          {formatSlotDate(booking.muhuratSlot.slotDate)} ·{" "}
                          {booking.muhuratSlot.startTimeIst}–{booking.muhuratSlot.endTimeIst} IST
                        </p>
                        {booking.muhuratSlot.muhuratLabel ? (
                          <p className="flex items-center gap-1 text-saffron">
                            <Sparkles className="h-3 w-3" />
                            {booking.muhuratSlot.muhuratLabel}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-muted">
                        <Clock className="h-3.5 w-3.5 text-saffron" />
                        Muhurat slot not selected yet — complete intake to reserve a slot.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-sand-border/80 bg-canvas/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink uppercase">
                      <Users className="h-3.5 w-3.5 text-saffron" />
                      Sankalp Summary
                    </div>
                    {booking.sankalpData ? (
                      <div className="mt-1.5 space-y-0.5 text-xs text-ink">
                        <p className="font-semibold">
                          {booking.sankalpData.devoteeName} · Gotra: {booking.sankalpData.gotra}
                        </p>
                        <p className="text-ink-muted">
                          {[
                            booking.sankalpData.nakshatra
                              ? `Nakshatra: ${booking.sankalpData.nakshatra}`
                              : null,
                            booking.sankalpData.rashi
                              ? `Rashi: ${booking.sankalpData.rashi}`
                              : null,
                            booking.sankalpData.familyMembers?.length
                              ? `+${booking.sankalpData.familyMembers.length} family member${booking.sankalpData.familyMembers.length === 1 ? "" : "s"}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Sankalp details saved for Pandit Ji"}
                        </p>
                      </div>
                    ) : booking.astrologyData?.dob ? (
                      <div className="mt-1.5 space-y-0.5 text-xs text-ink">
                        <p className="font-semibold">
                          DOB: {booking.astrologyData.dob}
                          {booking.astrologyData.tob ? ` · ${booking.astrologyData.tob}` : ""}
                        </p>
                        {booking.astrologyData.pob ? (
                          <p className="text-ink-muted">{booking.astrologyData.pob}</p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Pending devotee Sankalp &amp; birth intake details.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
