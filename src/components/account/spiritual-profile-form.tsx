"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Flame, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import type { SpiritualProfileDto } from "@/modules/account/account.types";

export interface SpiritualProfileFormProps {
  initialProfile: SpiritualProfileDto | null;
}

const LANGUAGE_OPTIONS = [
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "Hindi (हिन्दी)" },
  { value: "sa-IN", label: "Sanskrit (संस्कृतम्)" },
  { value: "mr-IN", label: "Marathi (मराठी)" },
  { value: "gu-IN", label: "Gujarati (ગુજરાતી)" },
  { value: "ta-IN", label: "Tamil (தமிழ்)" },
  { value: "te-IN", label: "Telugu (తెలుగు)" },
  { value: "kn-IN", label: "Kannada (ಕನ್ನಡ)" },
  { value: "bn-IN", label: "Bengali (বাংলা)" },
] as const;

const TRADITION_OPTIONS = [
  "Vedic / Smarta",
  "Vaishnava",
  "Shaiva",
  "Shakta",
  "North Indian Vedic",
  "South Indian Vedic",
  "Other / Family Custom",
] as const;

export function SpiritualProfileForm({ initialProfile }: SpiritualProfileFormProps) {
  const [gotra, setGotra] = React.useState(initialProfile?.gotra ?? "");
  const [kuldevta, setKuldevta] = React.useState(initialProfile?.kuldevta ?? "");
  const [ishtaDevta, setIshtaDevta] = React.useState(initialProfile?.ishtaDevta ?? "");
  const [tradition, setTradition] = React.useState(initialProfile?.tradition ?? "");
  const [preferredLanguage, setPreferredLanguage] = React.useState(
    initialProfile?.preferredLanguage ?? "en-IN"
  );
  const [sankalpNotes, setSankalpNotes] = React.useState(initialProfile?.sankalpNotes ?? "");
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
      setError("Please confirm your explicit consent below before saving your Spiritual Profile.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/account/profiles/spiritual", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gotra: gotra.trim() || null,
          kuldevta: kuldevta.trim() || null,
          ishtaDevta: ishtaDevta.trim() || null,
          tradition: tradition.trim() || null,
          preferredLanguage,
          sankalpNotes: sankalpNotes.trim() || null,
          consentGranted: true,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        profile?: SpiritualProfileDto;
        error?: string;
      } | null;

      if (!res.ok || !data?.profile) {
        throw new Error(data?.error ?? "Could not save your spiritual profile.");
      }

      setConsentRecordedAt(data.profile.consentRecordedAt);
      setSuccess(
        "Spiritual Profile saved and synced to your default Sankalp for 1-click Pooja booking."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save spiritual profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-saffron">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <CardTitle>Spiritual Identity &amp; Sankalp Defaults</CardTitle>
            <CardDescription className="mt-0.5">
              Save your Gotra, Kuldevta, and family tradition once to auto-fill Pooja Sankalp forms
              in a single click.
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="spiritual-gotra">Gotra</Label>
              <button
                type="button"
                onClick={() => setGotra("Kashyap")}
                className="cursor-pointer text-xs font-semibold text-saffron hover:underline"
              >
                Don&apos;t know? Use Kashyap
              </button>
            </div>
            <Input
              id="spiritual-gotra"
              value={gotra}
              onChange={(e) => setGotra(e.target.value)}
              placeholder="e.g., Bharadwaj, Kashyap, Vashishtha"
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="spiritual-kuldevta">Kuldevta / Kuldevi</Label>
            <Input
              id="spiritual-kuldevta"
              value={kuldevta}
              onChange={(e) => setKuldevta(e.target.value)}
              placeholder="e.g., Maa Vindhyavasini, Shri Khandoba"
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="spiritual-ishta">Ishta Devta</Label>
            <Input
              id="spiritual-ishta"
              value={ishtaDevta}
              onChange={(e) => setIshtaDevta(e.target.value)}
              placeholder="e.g., Lord Shiva, Maa Mahalakshmi, Shri Hanuman"
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="spiritual-tradition">Tradition / Sampradaya</Label>
            <select
              id="spiritual-tradition"
              value={tradition}
              onChange={(e) => setTradition(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
            >
              <option value="">Select tradition (optional)</option>
              {TRADITION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="spiritual-language">Preferred Ritual / Sankalp Language</Label>
            <select
              id="spiritual-language"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none sm:max-w-sm"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="spiritual-notes">Default Sankalp Notes &amp; Intentions</Label>
          <textarea
            id="spiritual-notes"
            rows={3}
            value={sankalpNotes}
            onChange={(e) => setSankalpNotes(e.target.value)}
            maxLength={600}
            placeholder="Optional pronunciation guidance, family lineage notes, or general well-being Sankalp wishes for Pandit Ji…"
            className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
          />
          <p className="text-right text-[11px] text-ink-muted">{sankalpNotes.length}/600</p>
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
              Vidhividhan securely storing my Gotra, Kuldevta, spiritual tradition, and Sankalp
              preferences solely to personalize my Pooja rituals and pre-fill future bookings. You
              may revoke consent or request data deletion anytime under{" "}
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
          <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Sparkles className="h-3.5 w-3.5 text-saffron" />
            Automatically syncs to your default Sankalp profile
          </p>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Profile…
              </>
            ) : (
              "Save Spiritual Profile"
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
