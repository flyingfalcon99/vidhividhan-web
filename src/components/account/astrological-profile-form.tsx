"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import type { ChartStyle } from "@/db/schema/booking";
import type { AstrologicalProfileDto } from "@/modules/account/account.types";

export interface AstrologicalProfileFormProps {
  initialProfile: AstrologicalProfileDto | null;
}

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "America/Toronto",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Singapore",
  "Australia/Sydney",
  "Pacific/Auckland",
] as const;

const VEDIC_RASHIS = [
  "Mesha (Aries)",
  "Vrishabha (Taurus)",
  "Mithuna (Gemini)",
  "Karka (Cancer)",
  "Simha (Leo)",
  "Kanya (Virgo)",
  "Tula (Libra)",
  "Vrishchika (Scorpio)",
  "Dhanu (Sagittarius)",
  "Makara (Capricorn)",
  "Kumbha (Aquarius)",
  "Meena (Pisces)",
] as const;

const VEDIC_NAKSHATRAS = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashirsha",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
] as const;

export function AstrologicalProfileForm({ initialProfile }: AstrologicalProfileFormProps) {
  const [dob, setDob] = React.useState(initialProfile?.dob ?? "");
  const [tob, setTob] = React.useState(initialProfile?.tob ?? "");
  const [pob, setPob] = React.useState(initialProfile?.pob ?? "");
  const [timezone, setTimezone] = React.useState(initialProfile?.timezone ?? "Asia/Kolkata");
  const [chartStyle, setChartStyle] = React.useState<ChartStyle>(
    initialProfile?.chartStyle ?? "NORTH_INDIAN"
  );
  const [rashi, setRashi] = React.useState(initialProfile?.rashi ?? "");
  const [nakshatra, setNakshatra] = React.useState(initialProfile?.nakshatra ?? "");
  const [consentGranted, setConsentGranted] = React.useState(
    Boolean(initialProfile?.consentRecordedAt)
  );
  const [consentRecordedAt, setConsentRecordedAt] = React.useState<string | null>(
    initialProfile?.consentRecordedAt ?? null
  );

  const [saving, setSaving] = React.useState(false);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!consentGranted) {
      setError(
        "Please confirm your explicit consent below before saving your Astrological Profile."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/account/profiles/astrological", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dob: dob.trim() || null,
          tob: tob.trim() || null,
          pob: pob.trim() || null,
          timezone: timezone.trim() || "Asia/Kolkata",
          chartStyle,
          rashi: rashi.trim() || null,
          nakshatra: nakshatra.trim() || null,
          consentGranted: true,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        profile?: AstrologicalProfileDto;
        error?: string;
      } | null;

      if (!res.ok || !data?.profile) {
        throw new Error(data?.error ?? "Could not save your astrological profile.");
      }

      setConsentRecordedAt(data.profile.consentRecordedAt);
      setSuccess(
        "Astrological Profile saved. Your preferred chart style & birth details are ready for Kundli previews and consultations."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save astrological profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-gold">
            <Sun className="h-5 w-5" />
          </div>
          <div>
            <CardTitle>Vedic Birth Chart &amp; Astrological Profile</CardTitle>
            <CardDescription className="mt-0.5">
              Store your birth date, time, place, and preferred Kundli chart layout for instant
              astrology previews and consultations.
            </CardDescription>
          </div>
        </div>

        {consentRecordedAt ? (
          <Badge variant="trust" className="gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Consent Recorded
          </Badge>
        ) : (
          <Badge variant="saffron">Not Configured</Badge>
        )}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-5">
        {/* Chart Style Toggle */}
        <div className="space-y-2">
          <Label>Preferred Kundli Chart Style</Label>
          <div className="grid grid-cols-2 gap-3 sm:max-w-md">
            {(
              [
                {
                  id: "NORTH_INDIAN",
                  title: "North Indian",
                  subtitle: "Diamond house chart",
                },
                {
                  id: "SOUTH_INDIAN",
                  title: "South Indian",
                  subtitle: "Fixed-sign square grid",
                },
              ] as const
            ).map((option) => {
              const selected = chartStyle === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setChartStyle(option.id)}
                  className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                    selected
                      ? "border-saffron bg-saffron-soft/75 shadow-2xs ring-1 ring-saffron/30"
                      : "border-sand-border bg-canvas/60 hover:border-saffron/50"
                  }`}
                >
                  <p className="text-sm font-bold text-ink">{option.title}</p>
                  <p className="text-xs text-ink-muted">{option.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Birth Details Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="astro-dob">Date of Birth</Label>
            <Input
              id="astro-dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-tob">Time of Birth (24-hour)</Label>
            <Input
              id="astro-tob"
              type="time"
              value={tob}
              onChange={(e) => setTob(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-pob">Place of Birth</Label>
            <Input
              id="astro-pob"
              value={pob}
              onChange={(e) => setPob(e.target.value)}
              placeholder="e.g., Varanasi, Uttar Pradesh, India"
              maxLength={150}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-tz">Birth Timezone</Label>
            <select
              id="astro-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-rashi">Janam Rashi (Moon Sign)</Label>
            <select
              id="astro-rashi"
              value={rashi}
              onChange={(e) => setRashi(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
            >
              <option value="">Select Rashi (optional)</option>
              {VEDIC_RASHIS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="astro-nakshatra">Janam Nakshatra</Label>
            <select
              id="astro-nakshatra"
              value={nakshatra}
              onChange={(e) => setNakshatra(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
            >
              <option value="">Select Nakshatra (optional)</option>
              {VEDIC_NAKSHATRAS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Explicit Consent Gate */}
        <div className="rounded-xl border border-saffron/30 bg-saffron-soft/45 p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded border-sand-border accent-saffron"
            />
            <span className="text-xs leading-relaxed text-ink">
              <strong className="font-semibold">Explicit Privacy Consent:</strong> I consent to
              Vidhividhan securely storing my birth date, time, place, Rashi, and Nakshatra to
              generate Vedic Kundli charts, Panchang calculations, and astrology reports. You may
              revoke consent anytime under{" "}
              <a href="/account/privacy" className="font-semibold text-saffron underline">
                Privacy &amp; Consent
              </a>
              .
            </span>
          </label>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-teal-trust/30 bg-teal-soft px-4 py-3 text-xs font-medium text-teal-trust"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Link
            href="/astrology/preview"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-saffron hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Open Free Kundli Preview Studio
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Profile…
              </>
            ) : (
              "Save Astrological Profile"
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
