"use client";

import * as React from "react";
import { AlertCircle, Bell, Calendar, CheckCircle2, Loader2, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  LIFE_EVENT_TYPES,
  type FamilyMemberDto,
  type LifeEventReminderDto,
  type LifeEventType,
} from "@/modules/account/account.types";

export interface LifeEventsManagerProps {
  initialReminders: LifeEventReminderDto[];
  familyMembers?: FamilyMemberDto[];
}

const EVENT_TYPE_LABELS: Record<LifeEventType, string> = {
  BIRTHDAY: "Birthday (Janamdin)",
  ANNIVERSARY: "Anniversary",
  SHRADDHA_TITHI: "Shraddha Tithi",
  FESTIVAL: "Festival Observance",
  CUSTOM: "Custom Occasion",
};

interface ReminderFormState {
  eventType: LifeEventType;
  title: string;
  familyMemberId: string;
  gregorianDate: string;
  lunarTithi: string;
  notifyDaysBefore: number;
  channelEmail: boolean;
  channelSms: boolean;
}

const EMPTY_REMINDER_FORM: ReminderFormState = {
  eventType: "BIRTHDAY",
  title: "",
  familyMemberId: "",
  gregorianDate: "",
  lunarTithi: "",
  notifyDaysBefore: 3,
  channelEmail: true,
  channelSms: false,
};

export function LifeEventsManager({
  initialReminders,
  familyMembers = [],
}: LifeEventsManagerProps) {
  const [reminders, setReminders] = React.useState<LifeEventReminderDto[]>(initialReminders);
  const [showForm, setShowForm] = React.useState(false);
  const [form, setForm] = React.useState<ReminderFormState>(EMPTY_REMINDER_FORM);

  const [submitting, setSubmitting] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.title.trim()) {
      setError("Please enter a title for this reminder.");
      return;
    }

    if (!form.gregorianDate.trim() && !form.lunarTithi.trim()) {
      setError("Please provide either a calendar date (MM-DD) or a Vedic Lunar Tithi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/account/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: form.eventType,
          title: form.title.trim(),
          familyMemberId: form.familyMemberId || null,
          gregorianDate: form.gregorianDate.trim() || null,
          lunarTithi: form.lunarTithi.trim() || null,
          notifyDaysBefore: Number(form.notifyDaysBefore) || 3,
          channelEmail: form.channelEmail,
          channelSms: form.channelSms,
          active: true,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        reminder?: LifeEventReminderDto;
        error?: string;
      } | null;

      if (!res.ok || !data?.reminder) {
        throw new Error(data?.error ?? "Could not create reminder.");
      }

      setReminders((prev) => [data.reminder!, ...prev]);
      setForm(EMPTY_REMINDER_FORM);
      setShowForm(false);
      setSuccess(`Saved reminder "${data.reminder.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create reminder.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(reminder: LifeEventReminderDto) {
    setError(null);
    setSuccess(null);
    setBusyId(reminder.id);
    try {
      const res = await fetch(`/api/account/reminders/${encodeURIComponent(reminder.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !reminder.active }),
      });

      const data = (await res.json().catch(() => null)) as {
        reminder?: LifeEventReminderDto;
        error?: string;
      } | null;

      if (!res.ok || !data?.reminder) {
        throw new Error(data?.error ?? "Could not update reminder.");
      }

      setReminders((prev) => prev.map((r) => (r.id === reminder.id ? data.reminder! : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle reminder.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(reminder: LifeEventReminderDto) {
    setError(null);
    setSuccess(null);
    setBusyId(reminder.id);
    try {
      const res = await fetch(`/api/account/reminders/${encodeURIComponent(reminder.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not delete reminder.");
      }
      setReminders((prev) => prev.filter((r) => r.id !== reminder.id));
      setSuccess(`Deleted reminder "${reminder.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete reminder.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card id="reminders" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-saffron">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <CardTitle>Important Life Events &amp; Tithi Reminders</CardTitle>
            <CardDescription className="mt-0.5">
              Never miss family birthdays, anniversaries, Shraddha Tithi, or personal Pooja dates.
            </CardDescription>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError(null);
            setSuccess(null);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Reminder
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl border border-teal-trust/30 bg-teal-soft px-4 py-3 text-xs font-medium text-teal-trust"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      ) : null}

      {showForm ? (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="mt-5 space-y-4 rounded-2xl border border-saffron/30 bg-canvas/85 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-serif text-base font-bold text-ink">New Spiritual Reminder</h4>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-sand hover:text-ink"
              aria-label="Close reminder form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rem-type">Occasion Type</Label>
              <select
                id="rem-type"
                value={form.eventType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, eventType: e.target.value as LifeEventType }))
                }
                className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
              >
                {LIFE_EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {EVENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rem-title">Occasion Title *</Label>
              <Input
                id="rem-title"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Mother's Birthday or Pitru Shraddha"
                maxLength={140}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rem-date">Annual Date (MM-DD)</Label>
              <Input
                id="rem-date"
                value={form.gregorianDate}
                onChange={(e) => setForm((f) => ({ ...f, gregorianDate: e.target.value }))}
                placeholder="MM-DD (e.g., 08-19)"
                maxLength={5}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rem-tithi">Lunar Tithi (optional)</Label>
              <Input
                id="rem-tithi"
                value={form.lunarTithi}
                onChange={(e) => setForm((f) => ({ ...f, lunarTithi: e.target.value }))}
                placeholder="e.g., Ashwin Krishna Paksha Ashtami"
                maxLength={100}
              />
            </div>

            {familyMembers.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="rem-member">Linked Family Member</Label>
                <select
                  id="rem-member"
                  value={form.familyMemberId}
                  onChange={(e) => setForm((f) => ({ ...f, familyMemberId: e.target.value }))}
                  className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
                >
                  <option value="">None / General family</option>
                  {familyMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.relation})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="rem-days">Notify Days Before</Label>
              <Input
                id="rem-days"
                type="number"
                min={0}
                max={30}
                value={form.notifyDaysBefore}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notifyDaysBefore: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1 text-sm text-ink">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.channelEmail}
                onChange={(e) => setForm((f) => ({ ...f, channelEmail: e.target.checked }))}
                className="h-4 w-4 rounded border-sand-border accent-saffron"
              />
              Email reminder
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.channelSms}
                onChange={(e) => setForm((f) => ({ ...f, channelSms: e.target.checked }))}
                className="h-4 w-4 rounded border-sand-border accent-saffron"
              />
              SMS reminder
            </label>
          </div>

          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save Reminder"
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {reminders.length > 0 ? (
        <ul className="mt-5 divide-y divide-sand">
          {reminders.map((rem) => {
            const isBusy = busyId === rem.id;
            return (
              <li
                key={rem.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-sm font-bold ${
                        rem.active ? "text-ink" : "text-ink-muted line-through"
                      }`}
                    >
                      {rem.title}
                    </p>
                    <Badge variant={rem.active ? "saffron" : "neutral"} className="text-[10px]">
                      {EVENT_TYPE_LABELS[rem.eventType]}
                    </Badge>
                  </div>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-saffron" />
                      {[rem.gregorianDate, rem.lunarTithi].filter(Boolean).join(" · ") ||
                        "Date pending"}
                    </span>
                    <span>·</span>
                    <span>Notify {rem.notifyDaysBefore}d before</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleActive(rem)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      rem.active
                        ? "border border-teal-trust/30 bg-teal-soft text-teal-trust hover:bg-teal-trust/15"
                        : "border border-sand-border bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    {rem.active ? "Active" : "Paused"}
                  </button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => void handleDelete(rem)}
                    aria-label={`Delete ${rem.title}`}
                    className="text-red-700 hover:bg-red-50 hover:text-red-800"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-sand-border bg-canvas/50 p-5 text-center">
          <p className="text-sm font-semibold text-ink">No personal reminders saved yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Add birthdays, wedding anniversaries, or ancestral Shraddha Tithi to see them on your
            dashboard.
          </p>
        </div>
      )}
    </Card>
  );
}
