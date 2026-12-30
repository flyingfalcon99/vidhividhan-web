"use client";

import * as React from "react";
import { AlertCircle, Calendar, Clock, Globe, Loader2, MapPin, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  astrologyPreviewSchema,
  CHART_STYLES,
  type AstrologyChartInput,
  type AstrologyChartResult,
  type ChartStyle,
} from "@/modules/astrology/astrology.types";

export interface AstrologyBirthFormProps {
  initialValues?: Partial<AstrologyChartInput>;
  onSubmit?: (input: AstrologyChartInput) => Promise<void> | void;
  onResult?: (result: AstrologyChartResult, input: AstrologyChartInput) => void;
  submitLabel?: string;
  loading?: boolean;
  className?: string;
}

const TIMEZONE_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "Asia/Kolkata", label: "India Standard Time (IST — Asia/Kolkata)" },
  { value: "America/New_York", label: "US Eastern (America/New_York)" },
  { value: "America/Chicago", label: "US Central (America/Chicago)" },
  { value: "America/Denver", label: "US Mountain (America/Denver)" },
  { value: "America/Los_Angeles", label: "US Pacific (America/Los_Angeles)" },
  { value: "America/Toronto", label: "Canada Eastern (America/Toronto)" },
  { value: "Europe/London", label: "United Kingdom (Europe/London)" },
  { value: "Europe/Berlin", label: "Central Europe (Europe/Berlin)" },
  { value: "Europe/Paris", label: "France (Europe/Paris)" },
  { value: "Asia/Dubai", label: "UAE (Asia/Dubai)" },
  { value: "Asia/Singapore", label: "Singapore (Asia/Singapore)" },
  { value: "Australia/Sydney", label: "Australia Eastern (Australia/Sydney)" },
  { value: "Pacific/Auckland", label: "New Zealand (Pacific/Auckland)" },
  { value: "UTC", label: "Coordinated Universal Time (UTC)" },
];

export function AstrologyBirthForm({
  initialValues,
  onSubmit,
  onResult,
  submitLabel = "Generate Vedic Kundli Preview",
  loading: externalLoading = false,
  className,
}: AstrologyBirthFormProps) {
  const [fullName, setFullName] = React.useState(initialValues?.fullName ?? "");
  const [dob, setDob] = React.useState(initialValues?.dob ?? "");
  const [tob, setTob] = React.useState(initialValues?.tob ?? "");
  const [pob, setPob] = React.useState(initialValues?.pob ?? "");
  const [timezone, setTimezone] = React.useState(initialValues?.timezone ?? "Asia/Kolkata");
  const [chartStyle, setChartStyle] = React.useState<ChartStyle>(
    initialValues?.chartStyle ?? "NORTH_INDIAN"
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<
    Partial<Record<keyof AstrologyChartInput, string>>
  >({});

  const isBusy = submitting || externalLoading;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isBusy) return;

    setError(null);
    setFieldErrors({});

    const parsed = astrologyPreviewSchema.safeParse({
      fullName: fullName.trim() || undefined,
      dob: dob.trim(),
      tob: tob.trim(),
      pob: pob.trim(),
      timezone,
      chartStyle,
    });

    if (!parsed.success) {
      const nextFieldErrors: Partial<Record<keyof AstrologyChartInput, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof AstrologyChartInput | undefined;
        if (key && !nextFieldErrors[key]) {
          nextFieldErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextFieldErrors);
      setError("Please review the highlighted birth details and try again.");
      return;
    }

    setSubmitting(true);
    try {
      if (onSubmit) {
        await onSubmit(parsed.data);
        return;
      }

      const res = await fetch("/api/astrology/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const json = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            chart?: AstrologyChartResult;
            result?: AstrologyChartResult;
            data?: AstrologyChartResult;
            error?: string;
          }
        | AstrologyChartResult
        | null;

      if (!res.ok) {
        const message =
          json && "error" in json && typeof json.error === "string"
            ? json.error
            : "Could not compute your Vedic birth chart. Please check your details and try again.";
        throw new Error(message);
      }

      const chartResult: AstrologyChartResult | undefined =
        json && "divisionalCharts" in json ? json : (json?.chart ?? json?.result ?? json?.data);

      if (!chartResult) {
        throw new Error("Astrology preview service returned an empty chart response.");
      }

      onResult?.(chartResult, parsed.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate birth chart. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className={cn("p-6", className)}>
      <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-5" noValidate>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-saffron">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Parashari Sidereal Lahiri Engine</span>
          </div>
          <h3 className="font-serif text-xl font-bold text-ink">Enter Birth Details</h3>
          <p className="text-sm text-ink-muted">
            Provide accurate date, time, and place of birth to compute your Lagna (D1), Navamsha
            (D9), Dashamsha (D10), and Vimshottari Dasha.
          </p>
        </div>

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="astro-full-name" className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-saffron" />
              <span>Full Name</span>
              <span className="text-xs font-normal text-ink-muted">(optional)</span>
            </Label>
            <Input
              id="astro-full-name"
              type="text"
              maxLength={120}
              disabled={isBusy}
              placeholder="e.g. Ananya Deshmukh"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            {fieldErrors.fullName ? (
              <p className="text-xs font-medium text-red-700">{fieldErrors.fullName}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-dob" className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-saffron" />
              <span>
                Date of Birth <span className="text-saffron">*</span>
              </span>
            </Label>
            <Input
              id="astro-dob"
              type="date"
              required
              disabled={isBusy}
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
            {fieldErrors.dob ? (
              <p className="text-xs font-medium text-red-700">{fieldErrors.dob}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-tob" className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-saffron" />
              <span>
                Time of Birth (24-hour) <span className="text-saffron">*</span>
              </span>
            </Label>
            <Input
              id="astro-tob"
              type="time"
              required
              disabled={isBusy}
              value={tob}
              onChange={(e) => setTob(e.target.value)}
            />
            {fieldErrors.tob ? (
              <p className="text-xs font-medium text-red-700">{fieldErrors.tob}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-pob" className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-saffron" />
              <span>
                Place of Birth <span className="text-saffron">*</span>
              </span>
            </Label>
            <Input
              id="astro-pob"
              type="text"
              required
              maxLength={150}
              disabled={isBusy}
              placeholder="e.g. Varanasi, Uttar Pradesh, India"
              value={pob}
              onChange={(e) => setPob(e.target.value)}
            />
            {fieldErrors.pob ? (
              <p className="text-xs font-medium text-red-700">{fieldErrors.pob}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-tz" className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-saffron" />
              <span>Timezone</span>
            </Label>
            <select
              id="astro-tz"
              disabled={isBusy}
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron disabled:cursor-not-allowed disabled:opacity-50"
            >
              {TIMEZONE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {fieldErrors.timezone ? (
              <p className="text-xs font-medium text-red-700">{fieldErrors.timezone}</p>
            ) : null}
          </div>
        </div>

        {/* Chart Style Pill Toggle */}
        <div className="space-y-2">
          <Label>Chart Style</Label>
          <div
            role="radiogroup"
            aria-label="Vedic chart style"
            className="grid grid-cols-2 gap-2 rounded-xl border border-sand-border bg-sand/45 p-1.5"
          >
            {CHART_STYLES.map((style) => {
              const isSelected = chartStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isBusy}
                  onClick={() => setChartStyle(style)}
                  className={cn(
                    "rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50",
                    isSelected
                      ? "bg-saffron text-white shadow-xs"
                      : "text-ink-muted hover:bg-surface hover:text-ink"
                  )}
                >
                  {style === "NORTH_INDIAN"
                    ? "North Indian (Diamond)"
                    : "South Indian (Square Grid)"}
                </button>
              );
            })}
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" disabled={isBusy} className="w-full">
          {isBusy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating Planetary Positions…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {submitLabel}
            </>
          )}
        </Button>
      </form>
    </Card>
  );
}
