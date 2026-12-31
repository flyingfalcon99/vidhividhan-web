"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Headphones,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Save,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SupportCategory, SupportPriority, SupportStatus } from "@/db/schema/account";
import type { AdminSupportTicketDto } from "@/modules/admin/support-admin.service";

const STATUS_FILTERS: Array<{ value: "ALL" | SupportStatus; label: string }> = [
  { value: "ALL", label: "All Tickets" },
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "WAITING_ON_CUSTOMER", label: "Waiting on Devotee" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

const CATEGORY_OPTIONS: Array<{ value: "ALL" | SupportCategory; label: string }> = [
  { value: "ALL", label: "All Categories" },
  { value: "YATRA_ENQUIRY", label: "Tirth Yatra Enquiry" },
  { value: "BOOKING", label: "Ritual Booking" },
  { value: "ORDER", label: "Order & Samagri" },
  { value: "ASTROLOGY_REPORT", label: "Astrology Report" },
  { value: "BILLING_GST", label: "Billing & GST" },
  { value: "ACCOUNT", label: "Account" },
  { value: "FEEDBACK", label: "Feedback" },
];

const STATUS_LABELS: Record<SupportStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  WAITING_ON_CUSTOMER: "Waiting on Devotee",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const CATEGORY_LABELS: Record<SupportCategory, string> = {
  BOOKING: "Ritual Booking",
  ORDER: "Order & Samagri",
  ASTROLOGY_REPORT: "Astrology Report",
  BILLING_GST: "Billing & GST",
  ACCOUNT: "Account",
  YATRA_ENQUIRY: "Tirth Yatra Enquiry",
  FEEDBACK: "Feedback",
};

function formatDateIst(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function getStatusBadgeVariant(status: SupportStatus): "saffron" | "trust" | "neutral" | "dark" {
  switch (status) {
    case "OPEN":
      return "saffron";
    case "IN_PROGRESS":
    case "WAITING_ON_CUSTOMER":
      return "neutral";
    case "RESOLVED":
      return "trust";
    case "CLOSED":
      return "dark";
  }
}

interface TicketDraft {
  status: SupportStatus;
  priority: SupportPriority;
  resolutionNotes: string;
}

export interface AdminSupportQueueProps {
  initialTickets?: AdminSupportTicketDto[];
}

export function AdminSupportQueue({ initialTickets }: AdminSupportQueueProps) {
  const [tickets, setTickets] = React.useState<AdminSupportTicketDto[]>(initialTickets ?? []);
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | SupportStatus>("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState<"ALL" | SupportCategory>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loading, setLoading] = React.useState(!initialTickets);
  const [error, setError] = React.useState<string | null>(null);

  const [drafts, setDrafts] = React.useState<Record<string, TicketDraft>>({});
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    ticketId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fetchTickets = React.useCallback(
    async (opts?: {
      status?: "ALL" | SupportStatus;
      category?: "ALL" | SupportCategory;
      search?: string;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        const nextStatus = opts?.status ?? statusFilter;
        const nextCategory = opts?.category ?? categoryFilter;
        const nextSearch = opts?.search ?? searchQuery;
        if (nextStatus !== "ALL") params.set("status", nextStatus);
        if (nextCategory !== "ALL") params.set("category", nextCategory);
        if (nextSearch.trim()) params.set("search", nextSearch.trim());

        const res = await fetch(`/api/admin/support?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json().catch(() => null)) as {
          tickets?: AdminSupportTicketDto[];
          error?: string;
        } | null;

        if (!res.ok) {
          throw new Error(data?.error ?? "Unable to load support tickets.");
        }

        setTickets(data?.tickets ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load support queue.");
      } finally {
        setLoading(false);
      }
    },
    [categoryFilter, searchQuery, statusFilter]
  );

  React.useEffect(() => {
    if (!initialTickets) {
      void fetchTickets();
    }
  }, [initialTickets, fetchTickets]);

  function getDraft(ticket: AdminSupportTicketDto): TicketDraft {
    return (
      drafts[ticket.id] ?? {
        status: ticket.status,
        priority: ticket.priority,
        resolutionNotes: ticket.resolutionNotes ?? "",
      }
    );
  }

  function updateDraft(ticket: AdminSupportTicketDto, patch: Partial<TicketDraft>) {
    setDrafts((prev) => ({
      ...prev,
      [ticket.id]: {
        ...getDraft(ticket),
        ...patch,
      },
    }));
  }

  async function saveTicket(ticket: AdminSupportTicketDto, override?: Partial<TicketDraft>) {
    const current = { ...getDraft(ticket), ...override };
    setSavingId(ticket.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/support/${encodeURIComponent(ticket.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: current.status,
          priority: current.priority,
          resolutionNotes: current.resolutionNotes.trim() || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        ticket?: AdminSupportTicketDto;
        error?: string;
      } | null;

      if (!res.ok || !payload?.ticket) {
        throw new Error(payload?.error ?? "Failed to save support update.");
      }

      const updated = payload.ticket;
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setDrafts((prev) => ({
        ...prev,
        [updated.id]: {
          status: updated.status,
          priority: updated.priority,
          resolutionNotes: updated.resolutionNotes ?? "",
        },
      }));
      setFeedback({
        ticketId: updated.id,
        type: "success",
        message: `Ticket ${updated.ticketCode} updated to ${STATUS_LABELS[updated.status]}.`,
      });
    } catch (err) {
      setFeedback({
        ticketId: ticket.id,
        type: "error",
        message: err instanceof Error ? err.message : "Could not update ticket.",
      });
    } finally {
      setSavingId(null);
    }
  }

  const yatraCount = tickets.filter((t) => t.category === "YATRA_ENQUIRY").length;

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTERS.map((opt) => {
                const active = statusFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                      void fetchTickets({ status: opt.value });
                    }}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "bg-ink text-white shadow-xs"
                        : "border border-sand-border bg-canvas text-ink-muted hover:border-saffron hover:text-saffron"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {yatraCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  const next = categoryFilter === "YATRA_ENQUIRY" ? "ALL" : "YATRA_ENQUIRY";
                  setCategoryFilter(next);
                  void fetchTickets({ category: next });
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  categoryFilter === "YATRA_ENQUIRY"
                    ? "border-saffron bg-saffron text-white"
                    : "border-saffron/30 bg-saffron-soft text-saffron hover:bg-saffron hover:text-white"
                )}
              >
                <Compass className="h-3.5 w-3.5" />
                Tirth Yatra Enquiries ({yatraCount})
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              aria-label="Filter by support category"
              value={categoryFilter}
              onChange={(e) => {
                const next = e.target.value as "ALL" | SupportCategory;
                setCategoryFilter(next);
                void fetchTickets({ category: next });
              }}
              className="flex h-10 rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 sm:w-56"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchTickets({ search: searchQuery });
              }}
              className="flex flex-1 items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ticket code, subject, devotee name or email…"
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="outline" size="md" disabled={loading}>
                Filter
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="md"
                disabled={loading}
                onClick={() => void fetchTickets()}
                aria-label="Refresh support tickets"
              >
                <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              </Button>
            </form>
          </div>
        </div>
      </Card>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* Tickets Queue */}
      {loading && tickets.length === 0 ? (
        <Card className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-saffron" />
          Loading support &amp; Tirth Yatra triage queue…
        </Card>
      ) : tickets.length === 0 ? (
        <Card className="py-16 text-center">
          <Headphones className="mx-auto h-9 w-9 text-ink-muted/50" />
          <p className="mt-3 font-serif text-lg font-bold text-ink">Support queue is clear</p>
          <p className="mt-1 text-sm text-ink-muted">
            No support tickets or Tirth Yatra enquiries match the selected filters.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {tickets.map((ticket) => {
            const draft = getDraft(ticket);
            const isYatra = ticket.category === "YATRA_ENQUIRY";
            const isSaving = savingId === ticket.id;

            return (
              <Card
                key={ticket.id}
                className={cn(
                  "p-5 transition-colors",
                  isYatra && "border-saffron/40 bg-gradient-to-br from-surface to-saffron-soft/30"
                )}
              >
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Left: Ticket Context & Message */}
                  <div className="space-y-3 lg:col-span-7">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-ink">
                        {ticket.ticketCode}
                      </span>
                      <Badge variant={getStatusBadgeVariant(ticket.status)}>
                        {STATUS_LABELS[ticket.status]}
                      </Badge>
                      <Badge variant={isYatra ? "saffron" : "neutral"}>
                        {isYatra ? <Compass className="h-3 w-3" /> : null}
                        {CATEGORY_LABELS[ticket.category]}
                      </Badge>
                      {ticket.priority === "HIGH" ? (
                        <Badge
                          variant="dark"
                          className="border border-amber-500/40 bg-amber-900 text-amber-100"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          HIGH PRIORITY
                        </Badge>
                      ) : null}
                      {ticket.orderNumber ? (
                        <Badge variant="neutral" className="font-mono text-[11px]">
                          Order {ticket.orderNumber}
                        </Badge>
                      ) : null}
                      {ticket.bookingCode ? (
                        <Badge variant="neutral" className="font-mono text-[11px]">
                          Booking {ticket.bookingCode}
                        </Badge>
                      ) : null}
                    </div>

                    <div>
                      <h3 className="font-serif text-lg font-bold text-ink">{ticket.subject}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span className="font-semibold text-ink">{ticket.userName}</span>
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {ticket.userEmail}
                        </span>
                        {ticket.userPhone ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {ticket.userPhone}
                          </span>
                        ) : null}
                        <span>Opened {formatDateIst(ticket.createdAt)}</span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-sand-border bg-canvas/80 p-3.5 text-sm leading-relaxed text-ink">
                      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        <MessageSquareText className="h-3.5 w-3.5 text-saffron" />
                        Devotee Message
                      </p>
                      <p className="whitespace-pre-wrap">{ticket.message}</p>
                    </div>
                  </div>

                  {/* Right: Inline Triage Controls & Resolution Notes */}
                  <div className="flex flex-col justify-between space-y-3 rounded-xl border border-sand-border bg-canvas/60 p-4 lg:col-span-5">
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor={`ticket-status-${ticket.id}`}>Status</Label>
                          <select
                            id={`ticket-status-${ticket.id}`}
                            value={draft.status}
                            onChange={(e) =>
                              updateDraft(ticket, { status: e.target.value as SupportStatus })
                            }
                            className="flex h-9 w-full rounded-lg border border-sand-border bg-surface px-2.5 text-xs font-semibold text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                          >
                            {Object.entries(STATUS_LABELS).map(([val, label]) => (
                              <option key={val} value={val}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={`ticket-priority-${ticket.id}`}>Priority</Label>
                          <select
                            id={`ticket-priority-${ticket.id}`}
                            value={draft.priority}
                            onChange={(e) =>
                              updateDraft(ticket, { priority: e.target.value as SupportPriority })
                            }
                            className="flex h-9 w-full rounded-lg border border-sand-border bg-surface px-2.5 text-xs font-semibold text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                          >
                            <option value="NORMAL">Normal</option>
                            <option value="HIGH">High Priority</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`ticket-notes-${ticket.id}`}>Resolution Notes</Label>
                        <textarea
                          id={`ticket-notes-${ticket.id}`}
                          rows={3}
                          value={draft.resolutionNotes}
                          onChange={(e) => updateDraft(ticket, { resolutionNotes: e.target.value })}
                          placeholder={
                            isYatra
                              ? "Shared Kashi/Haridwar Yatra itinerary, temple darshan dates & quote…"
                              : "Record resolution steps, refund/re-dispatch reference, or devotee callback notes…"
                          }
                          className="w-full rounded-lg border border-sand-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ticket.status === "OPEN" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isSaving}
                              onClick={() => void saveTicket(ticket, { status: "IN_PROGRESS" })}
                            >
                              Start Triage
                            </Button>
                          ) : null}
                          {ticket.status !== "RESOLVED" && ticket.status !== "CLOSED" ? (
                            <Button
                              type="button"
                              variant="subtle"
                              size="sm"
                              disabled={isSaving}
                              onClick={() => void saveTicket(ticket, { status: "RESOLVED" })}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Resolve
                            </Button>
                          ) : null}
                        </div>

                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isSaving}
                          onClick={() => void saveTicket(ticket)}
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Saving…
                            </>
                          ) : (
                            <>
                              <Save className="h-3.5 w-3.5" />
                              Save
                            </>
                          )}
                        </Button>
                      </div>

                      {feedback && feedback.ticketId === ticket.id ? (
                        <div
                          role="status"
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-xs font-medium",
                            feedback.type === "success"
                              ? "border-teal-trust/30 bg-teal-soft text-teal-trust"
                              : "border-red-200 bg-red-50 text-red-800"
                          )}
                        >
                          {feedback.message}
                        </div>
                      ) : null}
                    </div>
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
