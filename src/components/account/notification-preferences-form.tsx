"use client";

import * as React from "react";
import { Bell, Mail, MessageSquare, Save, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { NotificationPreferenceDto } from "@/modules/account/account.types";

export interface NotificationPreferencesFormProps {
  initialPreferences?: NotificationPreferenceDto;
}

const DEFAULT_PREFERENCES: NotificationPreferenceDto = {
  bookingUpdatesEmail: true,
  bookingUpdatesSms: false,
  reportReadyEmail: true,
  lifeEventRemindersEmail: true,
  lifeEventRemindersSms: false,
  festivalOccasionsEmail: true,
  promotionalEmail: false,
  updatedAt: "",
};

export function NotificationPreferencesForm({
  initialPreferences,
}: NotificationPreferencesFormProps) {
  const [prefs, setPrefs] = React.useState<NotificationPreferenceDto>(
    initialPreferences ?? DEFAULT_PREFERENCES
  );
  const [loading, setLoading] = React.useState(initialPreferences === undefined);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      if (initialPreferences !== undefined) return;
      setLoading(true);
      try {
        const res = await fetch("/api/account/notifications");
        if (res.ok) {
          const json = (await res.json()) as { preferences?: NotificationPreferenceDto };
          if (!cancelled && json.preferences) {
            setPrefs(json.preferences);
          }
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: "error", message: "Could not load notification preferences." });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialPreferences]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingUpdatesEmail: prefs.bookingUpdatesEmail,
          bookingUpdatesSms: prefs.bookingUpdatesSms,
          reportReadyEmail: prefs.reportReadyEmail,
          lifeEventRemindersEmail: prefs.lifeEventRemindersEmail,
          lifeEventRemindersSms: prefs.lifeEventRemindersSms,
          festivalOccasionsEmail: prefs.festivalOccasionsEmail,
          promotionalEmail: prefs.promotionalEmail,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        preferences?: NotificationPreferenceDto;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Unable to save notification preferences.");
      }
      if (json.preferences) {
        setPrefs(json.preferences);
      }
      setFeedback({ type: "success", message: "Notification preferences saved." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to save notification preferences.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-saffron" />
            <CardTitle>Notification Preferences</CardTitle>
          </div>
          <CardDescription>
            Choose which ritual updates, report deliveries, and auspicious Tithi reminders reach
            your inbox or phone.
          </CardDescription>
        </div>
        <Badge variant="neutral">SMS via MSG91 · Coming Soon</Badge>
      </div>

      {feedback ? (
        <div
          role="status"
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-teal-trust/25 bg-teal-soft text-teal-trust"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading notification settings…</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email Channel */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
              <Mail className="h-3.5 w-3.5 text-saffron" />
              Email Notifications (Active via Resend)
            </div>

            <div className="divide-y divide-sand-border rounded-xl border border-sand-border bg-canvas/60 px-4">
              <PreferenceToggleRow
                id="notif-booking-email"
                title="Ritual Booking & Order Updates"
                description="Sankalp confirmation, Pandit assignment, Samagri dispatch, and Prasadam tracking."
                checked={prefs.bookingUpdatesEmail}
                onChange={(checked) => setPrefs({ ...prefs, bookingUpdatesEmail: checked })}
              />
              <PreferenceToggleRow
                id="notif-report-email"
                title="Astrology & Kundali Report Ready"
                description="Instant email alert when your personalized Vedic report PDF is ready in your library."
                checked={prefs.reportReadyEmail}
                onChange={(checked) => setPrefs({ ...prefs, reportReadyEmail: checked })}
              />
              <PreferenceToggleRow
                id="notif-life-event-email"
                title="Personal Life-Event & Shraddha Tithi Reminders"
                description="Advance alerts for family birthdays, anniversaries, and ancestral Tithis you save."
                checked={prefs.lifeEventRemindersEmail}
                onChange={(checked) => setPrefs({ ...prefs, lifeEventRemindersEmail: checked })}
              />
              <PreferenceToggleRow
                id="notif-festival-email"
                title="Auspicious Festivals & Temple Occasions"
                description="Seasonal muhurat alerts for Ekadashi, Shivaratri, Navaratri, and sacred temple pujas."
                checked={prefs.festivalOccasionsEmail}
                onChange={(checked) => setPrefs({ ...prefs, festivalOccasionsEmail: checked })}
              />
              <PreferenceToggleRow
                id="notif-promo-email"
                title="Vidhividhan Offers & Spiritual Guides"
                description="Occasional devotional guides, seasonal Samagri bundles, and devotee privileges."
                checked={prefs.promotionalEmail}
                onChange={(checked) => setPrefs({ ...prefs, promotionalEmail: checked })}
              />
            </div>
          </div>

          {/* SMS Channel (MSG91 Coming Soon) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
              <MessageSquare className="h-3.5 w-3.5 text-saffron" />
              SMS Alerts
              <Badge variant="saffron">MSG91 Coming Soon</Badge>
            </div>

            <div className="divide-y divide-sand-border rounded-xl border border-sand-border bg-sand/35 px-4">
              <PreferenceToggleRow
                id="notif-booking-sms"
                title="Booking & Prasadam Dispatch SMS"
                description="Short SMS alerts when your Pandit starts Sankalp or your Prasadam leaves the temple. Activates once Indian DLT templates are live."
                badgeText="MSG91 Coming Soon"
                checked={prefs.bookingUpdatesSms}
                onChange={(checked) => setPrefs({ ...prefs, bookingUpdatesSms: checked })}
              />
              <PreferenceToggleRow
                id="notif-life-event-sms"
                title="Life-Event & Tithi Reminder SMS"
                description="Receive SMS reminders ahead of saved family Tithis and auspicious occasions once MSG91 SMS activates."
                badgeText="MSG91 Coming Soon"
                checked={prefs.lifeEventRemindersSms}
                onChange={(checked) => setPrefs({ ...prefs, lifeEventRemindersSms: checked })}
              />
            </div>
          </div>

          <div className="flex items-center justify-end pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving Preferences…" : "Save Preferences"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

function PreferenceToggleRow({
  id,
  title,
  description,
  badgeText,
  checked,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  badgeText?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex items-start justify-between gap-4 py-3.5 cursor-pointer">
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink">{title}</span>
          {badgeText ? <Badge variant="neutral">{badgeText}</Badge> : null}
        </div>
        <p className="text-xs text-ink-muted">{description}</p>
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-saffron cursor-pointer"
      />
    </label>
  );
}
