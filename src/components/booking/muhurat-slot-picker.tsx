"use client";

import * as React from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BookingArchetype, MuhuratSlotDto } from "@/modules/booking/booking.types";

export interface MuhuratSlotPickerProps {
  archetype: BookingArchetype;
  selectedSlotId: string | null;
  onSelect: (slot: MuhuratSlotDto) => void;
  initialSlots?: MuhuratSlotDto[];
  refreshKey?: number;
  disabled?: boolean;
  className?: string;
}

function formatIstClock(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatDatePillParts(isoDate: string): {
  weekday: string;
  day: string;
  month: string;
  fullLabel: string;
} {
  const parsed = new Date(`${isoDate}T12:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) {
    return { weekday: "", day: isoDate, month: "", fullLabel: isoDate };
  }
  const weekday = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
  const day = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
  const month = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
  const fullLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);

  return { weekday, day, month, fullLabel };
}

function formatLocalPreview(
  slotDate: string,
  startTimeIst: string,
  endTimeIst: string,
  localTimeZone: string | null
): string | null {
  if (!localTimeZone) return null;
  if (localTimeZone === "Asia/Kolkata" || localTimeZone === "Asia/Calcutta") {
    return null;
  }

  const startDt = new Date(`${slotDate}T${startTimeIst}:00+05:30`);
  const endDt = new Date(`${slotDate}T${endTimeIst}:00+05:30`);
  if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime())) return null;

  try {
    const timeFmt = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: localTimeZone,
    });
    const tzNameFmt = new Intl.DateTimeFormat(undefined, {
      timeZoneName: "short",
      timeZone: localTimeZone,
    });
    const tzPart =
      tzNameFmt.formatToParts(startDt).find((p) => p.type === "timeZoneName")?.value ??
      localTimeZone;

    const startDayKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: localTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(startDt);

    const dayPrefix =
      startDayKey !== slotDate
        ? `${new Intl.DateTimeFormat(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            timeZone: localTimeZone,
          }).format(startDt)}, `
        : "";

    return `${dayPrefix}${timeFmt.format(startDt)} – ${timeFmt.format(endDt)} ${tzPart}`;
  } catch {
    return null;
  }
}

export function MuhuratSlotPicker({
  archetype,
  selectedSlotId,
  onSelect,
  initialSlots,
  refreshKey = 0,
  disabled = false,
  className,
}: MuhuratSlotPickerProps) {
  const [slots, setSlots] = React.useState<MuhuratSlotDto[]>(initialSlots ?? []);
  const [loading, setLoading] = React.useState<boolean>(!initialSlots);
  const [error, setError] = React.useState<string | null>(null);
  const [localTimeZone, setLocalTimeZone] = React.useState<string | null>(null);
  const [activeDate, setActiveDate] = React.useState<string | null>(null);
  const didSkipInitialFetch = React.useRef<boolean>(Boolean(initialSlots));

  React.useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setLocalTimeZone(tz);
    } catch {
      // Ignore if environment lacks Intl timezone support
    }
  }, []);

  const fetchSlots = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/slots?archetype=${encodeURIComponent(archetype)}`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            slots?: MuhuratSlotDto[];
            data?: { slots?: MuhuratSlotDto[] };
            error?: string;
          }
        | MuhuratSlotDto[]
        | null;

      if (!res.ok) {
        const msg =
          json && !Array.isArray(json) && json.error
            ? json.error
            : "Could not load available Muhurat slots.";
        throw new Error(msg);
      }

      const resolvedSlots = Array.isArray(json) ? json : (json?.slots ?? json?.data?.slots ?? []);
      setSlots(resolvedSlots);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load available Muhurat slots.");
    } finally {
      setLoading(false);
    }
  }, [archetype]);

  React.useEffect(() => {
    if (didSkipInitialFetch.current && refreshKey === 0) {
      didSkipInitialFetch.current = false;
      return;
    }
    void fetchSlots();
  }, [fetchSlots, refreshKey]);

  const groupedByDate = React.useMemo(() => {
    const map = new Map<string, MuhuratSlotDto[]>();
    const sorted = [...slots].sort((a, b) => {
      const dateCmp = a.slotDate.localeCompare(b.slotDate);
      if (dateCmp !== 0) return dateCmp;
      return a.startTimeIst.localeCompare(b.startTimeIst);
    });
    for (const slot of sorted) {
      const list = map.get(slot.slotDate) ?? [];
      list.push(slot);
      map.set(slot.slotDate, list);
    }
    return Array.from(map.entries());
  }, [slots]);

  React.useEffect(() => {
    if (groupedByDate.length === 0) {
      setActiveDate(null);
      return;
    }
    if (selectedSlotId) {
      const matchingSlot = slots.find((s) => s.id === selectedSlotId);
      if (matchingSlot) {
        setActiveDate(matchingSlot.slotDate);
        return;
      }
    }
    if (!activeDate || !groupedByDate.some(([date]) => date === activeDate)) {
      const firstDateWithAvailability =
        groupedByDate.find(([, daySlots]) => daySlots.some((s) => s.availableSpots > 0))?.[0] ??
        groupedByDate[0]?.[0] ??
        null;
      setActiveDate(firstDateWithAvailability);
    }
  }, [groupedByDate, selectedSlotId, slots, activeDate]);

  const activeSlots = React.useMemo(() => {
    if (!activeDate) return [];
    return groupedByDate.find(([d]) => d === activeDate)?.[1] ?? [];
  }, [groupedByDate, activeDate]);

  const activeDateHeader = activeDate ? formatDatePillParts(activeDate).fullLabel : "";

  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Calendar className="h-4 w-4 text-saffron" />
            <span>
              {archetype === "PUJA_RITUAL"
                ? "Choose an Auspicious Muhurat Date & Slot"
                : "Choose Your Consultation Date & Slot"}
            </span>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Globe className="h-3.5 w-3.5 text-gold" />
            <span>
              Temple timings shown in <strong>IST (Asia/Kolkata)</strong>
              {localTimeZone &&
              localTimeZone !== "Asia/Kolkata" &&
              localTimeZone !== "Asia/Calcutta"
                ? ` with live conversion to ${localTimeZone}`
                : "."}
            </span>
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={loading || disabled}
          onClick={() => void fetchSlots()}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh Slots
        </Button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void fetchSlots()}>
            Try Again
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-20 w-20 shrink-0 animate-pulse rounded-xl border border-sand-border bg-sand/60"
              />
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-sand-border bg-sand/50"
              />
            ))}
          </div>
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="rounded-xl border border-dashed border-sand-border bg-sand/30 p-8 text-center">
          <Calendar className="mx-auto h-7 w-7 text-ink-muted/60" />
          <p className="mt-2 font-serif text-base font-bold text-ink">No upcoming slots found</p>
          <p className="mt-1 text-xs text-ink-muted">
            New Muhurat slots are opened daily by our temple Acharya desk. Please refresh or check
            back shortly.
          </p>
        </div>
      ) : (
        <>
          {/* Date Pills */}
          <div
            role="tablist"
            aria-label="Available dates in IST"
            className="flex gap-2.5 overflow-x-auto pb-1.5"
          >
            {groupedByDate.map(([dateStr, daySlots]) => {
              const parts = formatDatePillParts(dateStr);
              const isSelectedDate = dateStr === activeDate;
              const openCount = daySlots.filter((s) => s.availableSpots > 0).length;
              const hasAuspicious = daySlots.some(
                (s) => s.availableSpots > 0 && (s.isAuspicious || Boolean(s.muhuratLabel))
              );

              return (
                <button
                  key={dateStr}
                  type="button"
                  role="tab"
                  aria-selected={isSelectedDate}
                  disabled={disabled}
                  onClick={() => setActiveDate(dateStr)}
                  className={cn(
                    "relative flex min-w-[82px] shrink-0 flex-col items-center rounded-xl border px-3 py-2.5 text-center transition-all cursor-pointer disabled:opacity-50",
                    isSelectedDate
                      ? "border-saffron bg-saffron text-white shadow-xs"
                      : openCount === 0
                        ? "border-sand-border bg-sand/40 text-ink-muted/70"
                        : "border-sand-border bg-surface text-ink hover:border-saffron/60 hover:bg-saffron-soft/40"
                  )}
                >
                  <span
                    className={cn(
                      "text-[11px] font-semibold uppercase tracking-wider",
                      isSelectedDate ? "text-white/85" : "text-ink-muted"
                    )}
                  >
                    {parts.weekday}
                  </span>
                  <span className="mt-0.5 font-serif text-xl font-bold leading-tight">
                    {parts.day}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      isSelectedDate ? "text-white/90" : "text-ink-muted"
                    )}
                  >
                    {parts.month}
                  </span>
                  {hasAuspicious ? (
                    <span
                      className={cn(
                        "mt-1 h-1.5 w-1.5 rounded-full",
                        isSelectedDate ? "bg-white" : "bg-gold"
                      )}
                      title="Auspicious Muhurat available"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Slots for selected IST date */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span className="font-semibold text-ink">{activeDateHeader}</span>
              <span>
                {activeSlots.filter((s) => s.availableSpots > 0).length} of {activeSlots.length}{" "}
                slots open
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {activeSlots.map((slot) => {
                const isFull = slot.availableSpots <= 0;
                const isSelected = slot.id === selectedSlotId;
                const localPreview = formatLocalPreview(
                  slot.slotDate,
                  slot.startTimeIst,
                  slot.endTimeIst,
                  localTimeZone
                );
                const auspiciousText =
                  slot.muhuratLabel ?? (slot.isAuspicious ? "Auspicious Muhurat" : null);

                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={disabled || isFull}
                    onClick={() => onSelect(slot)}
                    className={cn(
                      "group relative flex flex-col justify-between gap-2.5 rounded-xl border p-4 text-left transition-all",
                      isFull
                        ? "cursor-not-allowed border-sand-border bg-sand/35 opacity-60"
                        : isSelected
                          ? "cursor-pointer border-saffron bg-saffron-soft/75 ring-2 ring-saffron/25"
                          : "cursor-pointer border-sand-border bg-surface hover:border-saffron/70 hover:shadow-xs"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold text-ink">
                          <Clock className="h-4 w-4 text-saffron" />
                          <span>
                            {formatIstClock(slot.startTimeIst)} – {formatIstClock(slot.endTimeIst)}
                          </span>
                          <span className="text-xs font-medium text-ink-muted">IST</span>
                        </div>
                        {localPreview ? (
                          <p className="text-xs text-ink-muted">
                            Your local time:{" "}
                            <span className="font-medium text-ink">{localPreview}</span>
                          </p>
                        ) : null}
                      </div>

                      {isSelected ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-saffron" />
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {auspiciousText ? (
                        <Badge variant="saffron" className="gap-1">
                          <Sparkles className="h-3 w-3 text-gold" />
                          {auspiciousText}
                        </Badge>
                      ) : (
                        <span />
                      )}

                      {isFull ? (
                        <Badge variant="neutral">Slot Full</Badge>
                      ) : slot.availableSpots <= 2 ? (
                        <Badge variant="saffron">
                          Only {slot.availableSpots} {slot.availableSpots === 1 ? "spot" : "spots"}{" "}
                          left
                        </Badge>
                      ) : (
                        <Badge variant="trust">{slot.availableSpots} spots left</Badge>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
