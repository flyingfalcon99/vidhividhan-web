"use client";

import * as React from "react";
import { CheckCircle2, Clock, Headphones, MessageSquarePlus, Send, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  type SupportCategory,
  type SupportPriority,
  type SupportStatus,
  type SupportTicketDto,
} from "@/modules/account/account.types";

export interface SupportTicketsPanelProps {
  initialTickets?: SupportTicketDto[];
  defaultCategory?: SupportCategory;
}

const CATEGORY_LABELS: Record<SupportCategory, string> = {
  BOOKING: "Puja / Ritual Booking",
  ORDER: "Samagri Order & Delivery",
  ASTROLOGY_REPORT: "Astrology & Kundali Report",
  BILLING_GST: "Billing & GST Invoice",
  ACCOUNT: "Account & Privacy",
  YATRA_ENQUIRY: "Tirth Yatra Enquiry",
  FEEDBACK: "Feedback & Suggestions",
};

const STATUS_META: Record<
  SupportStatus,
  { label: string; variant: "saffron" | "trust" | "neutral" | "dark" }
> = {
  OPEN: { label: "Open", variant: "saffron" },
  IN_PROGRESS: { label: "In Progress", variant: "dark" },
  WAITING_ON_CUSTOMER: { label: "Awaiting Your Reply", variant: "saffron" },
  RESOLVED: { label: "Resolved", variant: "trust" },
  CLOSED: { label: "Closed", variant: "neutral" },
};

function formatTicketDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SupportTicketsPanel({
  initialTickets,
  defaultCategory = "BOOKING",
}: SupportTicketsPanelProps) {
  const [tickets, setTickets] = React.useState<SupportTicketDto[]>(initialTickets ?? []);
  const [loading, setLoading] = React.useState(initialTickets === undefined);
  const [submitting, setSubmitting] = React.useState(false);

  const [category, setCategory] = React.useState<SupportCategory>(defaultCategory);
  const [priority, setPriority] = React.useState<SupportPriority>("NORMAL");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [orderId, setOrderId] = React.useState("");
  const [bookingId, setBookingId] = React.useState("");

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      if (initialTickets !== undefined) return;
      setLoading(true);
      try {
        const res = await fetch("/api/account/support");
        if (res.ok) {
          const json = (await res.json()) as { tickets?: SupportTicketDto[] };
          if (!cancelled) setTickets(json.tickets ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: "error", message: "Unable to load support tickets." });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialTickets]);

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          priority,
          subject,
          message,
          orderId: orderId.trim() || null,
          bookingId: bookingId.trim() || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ticket?: SupportTicketDto;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Unable to submit support ticket.");
      }

      if (json.ticket) {
        setTickets((prev) => [json.ticket!, ...prev]);
      }
      setSubject("");
      setMessage("");
      setOrderId("");
      setBookingId("");
      setPriority("NORMAL");
      setFeedback({
        type: "success",
        message: json.ticket
          ? `Support ticket ${json.ticket.ticketCode} created. An acknowledgement has been emailed to you.`
          : "Your support request has been submitted.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to submit support ticket.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-teal-trust/25 bg-teal-soft text-teal-trust"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* New Ticket / Tirth Yatra Enquiry Form */}
      <Card>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-5 w-5 text-saffron" />
              <CardTitle>Raise a Support Request or Tirth Yatra Enquiry</CardTitle>
            </div>
            <CardDescription>
              Need help with a Sankalp booking, GST invoice, Samagri parcel, or planning a sacred
              Tirth Yatra? Our Devotee Seva Desk responds promptly.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="subtle"
            size="sm"
            onClick={() => {
              setCategory("YATRA_ENQUIRY");
              if (!subject) setSubject("Tirth Yatra Pilgrimage Enquiry");
            }}
          >
            Quick-Select Tirth Yatra Enquiry
          </Button>
        </div>

        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="support-category">Category *</Label>
              <select
                id="support-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
              >
                {SUPPORT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="support-priority">Priority *</Label>
              <select
                id="support-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as SupportPriority)}
                className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
              >
                {SUPPORT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p === "HIGH" ? "High (Time-Sensitive Ritual / Billing)" : "Normal"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="support-order-ref">Related Order ID or Number (Optional)</Label>
              <Input
                id="support-order-ref"
                placeholder="e.g. VV-20260415-ABC123"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="support-booking-ref">Related Booking ID or Code (Optional)</Label>
              <Input
                id="support-booking-ref"
                placeholder="e.g. VV-BK-..."
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="support-subject">Subject *</Label>
            <Input
              id="support-subject"
              required
              minLength={3}
              maxLength={160}
              placeholder="Brief summary of your request or Yatra destination"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="support-message">Details *</Label>
            <textarea
              id="support-message"
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              placeholder="Share relevant dates, family count, GST details, or ritual preferences…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={submitting}>
              <Send className="h-4 w-4" />
              {submitting ? "Submitting Ticket…" : "Submit Support Request"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Tickets List */}
      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Headphones className="h-5 w-5 text-saffron" />
            <CardTitle>Your Support Tickets ({tickets.length})</CardTitle>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-ink-muted">Loading your support history…</p>
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-sand-border bg-canvas/50 py-8 text-center">
            <p className="text-sm font-medium text-ink">No support tickets yet</p>
            <p className="mt-1 text-xs text-ink-muted">
              Any help request, deletion request, or Tirth Yatra enquiry you raise will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => {
              const statusInfo = STATUS_META[ticket.status];
              return (
                <div
                  key={ticket.id}
                  className="rounded-xl border border-sand-border bg-canvas/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-saffron">
                          {ticket.ticketCode}
                        </span>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                        <Badge variant="neutral">{CATEGORY_LABELS[ticket.category]}</Badge>
                        {ticket.priority === "HIGH" ? (
                          <Badge variant="dark">High Priority</Badge>
                        ) : null}
                      </div>
                      <h4 className="font-serif text-base font-bold text-ink">{ticket.subject}</h4>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTicketDate(ticket.createdAt)}
                    </span>
                  </div>

                  <p className="whitespace-pre-line text-sm text-ink-muted">{ticket.message}</p>

                  {ticket.resolutionNotes ? (
                    <div className="rounded-lg border border-teal-trust/25 bg-teal-soft/75 p-3 text-xs text-ink">
                      <p className="mb-1 inline-flex items-center gap-1.5 font-semibold text-teal-trust">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Vidhividhan Seva Desk Resolution Notes
                      </p>
                      <p className="whitespace-pre-line text-ink-muted">{ticket.resolutionNotes}</p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
