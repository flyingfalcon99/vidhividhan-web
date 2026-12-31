"use client";

import * as React from "react";
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  List,
  Loader2,
  Paperclip,
  Radio,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video,
} from "lucide-react";
import { DeliverableUploader } from "@/components/admin/deliverable-uploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import type { UserRole } from "@/db/schema/auth";
import type { BookingArchetype, RitualBookingStatus } from "@/db/schema/booking";
import type { AssignableStaffDto, RitualOpsBookingDto } from "@/modules/admin/ritual-ops.service";

export interface RitualCalendarProps {
  initialBookings?: RitualOpsBookingDto[];
  initialStaff?: AssignableStaffDto[];
  actorRole?: UserRole;
  actorUserId?: string;
}

const ALL_STATUSES: readonly RitualBookingStatus[] = [
  "PENDING_INTAKE",
  "SCHEDULED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "RESCHEDULED",
  "CANCELLED",
];

const STAFF_PROGRESS_STATUSES: readonly RitualBookingStatus[] = ["IN_PROGRESS", "COMPLETED"];

const STATUS_LABELS: Record<RitualBookingStatus, string> = {
  PENDING_INTAKE: "Pending Intake",
  SCHEDULED: "Scheduled",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  RESCHEDULED: "Rescheduled",
  CANCELLED: "Cancelled",
};

function getStatusBadgeClass(status: RitualBookingStatus): string {
  switch (status) {
    case "COMPLETED":
      return "border-teal-trust/25 bg-teal-soft text-teal-trust";
    case "IN_PROGRESS":
      return "border-saffron/30 bg-saffron-soft text-saffron";
    case "ASSIGNED":
      return "border-amber-300 bg-amber-50 text-amber-900";
    case "SCHEDULED":
      return "border-gold/30 bg-sand text-ink";
    case "RESCHEDULED":
      return "border-amber-300 bg-amber-50 text-amber-800";
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-700";
    case "PENDING_INTAKE":
    default:
      return "border-sand-border bg-sand text-ink-muted";
  }
}

function formatIstSlot(booking: RitualOpsBookingDto): string {
  if (booking.slotDate && booking.startTimeIst && booking.endTimeIst) {
    return `${booking.slotDate} · ${booking.startTimeIst} – ${booking.endTimeIst} IST`;
  }
  if (booking.scheduledAt) {
    return (
      new Date(booking.scheduledAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " IST"
    );
  }
  return "Slot pending devotee intake";
}

interface BookingDraft {
  assignedStaffId: string;
  status: RitualBookingStatus;
  livestreamUrl: string;
  recordingUrl: string;
}

function draftFromBooking(booking: RitualOpsBookingDto): BookingDraft {
  return {
    assignedStaffId: booking.assignedStaffId ?? "",
    status: booking.status,
    livestreamUrl: booking.livestreamUrl ?? "",
    recordingUrl: booking.recordingUrl ?? "",
  };
}

export function RitualCalendar({
  initialBookings,
  initialStaff,
  actorRole: initialActorRole,
}: RitualCalendarProps) {
  const [bookings, setBookings] = React.useState<RitualOpsBookingDto[]>(initialBookings ?? []);
  const [staff, setStaff] = React.useState<AssignableStaffDto[]>(initialStaff ?? []);
  const [actorRole, setActorRole] = React.useState<UserRole>(initialActorRole ?? "admin");

  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [archetypeFilter, setArchetypeFilter] = React.useState<string>("ALL");
  const [staffFilter, setStaffFilter] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [viewMode, setViewMode] = React.useState<"calendar" | "list">("calendar");

  const [loading, setLoading] = React.useState<boolean>(!initialBookings);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [drafts, setDrafts] = React.useState<Record<string, BookingDraft>>(() => {
    const map: Record<string, BookingDraft> = {};
    for (const b of initialBookings ?? []) {
      map[b.id] = draftFromBooking(b);
    }
    return map;
  });

  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [cardFeedback, setCardFeedback] = React.useState<
    Record<string, { type: "success" | "error"; message: string }>
  >({});
  const [expandedDeliverables, setExpandedDeliverables] = React.useState<Record<string, boolean>>(
    {}
  );

  const canAssignStaff = actorRole === "admin" || actorRole === "manager";
  const isStaffScoped = actorRole === "pandit" || actorRole === "astrologer";

  const syncBookingsState = React.useCallback((nextBookings: RitualOpsBookingDto[]) => {
    setBookings(nextBookings);
    setDrafts((prev) => {
      const updated = { ...prev };
      for (const b of nextBookings) {
        updated[b.id] = draftFromBooking(b);
      }
      return updated;
    });
  }, []);

  const fetchBookings = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (archetypeFilter !== "ALL") params.set("archetype", archetypeFilter);
      if (canAssignStaff && staffFilter !== "ALL") params.set("assignedStaffId", staffFilter);

      const queryStr = params.toString();
      const res = await fetch(`/api/admin/bookings${queryStr ? `?${queryStr}` : ""}`, {
        cache: "no-store",
      });
      const payload = (await res.json().catch(() => null)) as {
        bookings?: RitualOpsBookingDto[];
        staff?: AssignableStaffDto[];
        actor?: { userId: string; role: UserRole; name: string };
        error?: string;
      } | null;

      if (!res.ok || !payload?.bookings) {
        throw new Error(payload?.error ?? "Unable to load ritual schedule.");
      }

      syncBookingsState(payload.bookings);
      if (payload.staff) setStaff(payload.staff);
      if (payload.actor?.role) setActorRole(payload.actor.role);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load ritual calendar.");
    } finally {
      setLoading(false);
    }
  }, [archetypeFilter, canAssignStaff, staffFilter, statusFilter, syncBookingsState]);

  React.useEffect(() => {
    if (!initialBookings) {
      void fetchBookings();
    }
  }, [fetchBookings, initialBookings]);

  const filteredBookings = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (archetypeFilter !== "ALL" && b.archetype !== archetypeFilter) return false;
      if (canAssignStaff && staffFilter !== "ALL") {
        if (staffFilter === "UNASSIGNED" && b.assignedStaffId !== null) return false;
        if (staffFilter !== "UNASSIGNED" && b.assignedStaffId !== staffFilter) return false;
      }
      if (!q) return true;
      const fields = [
        b.bookingCode,
        b.orderNumber,
        b.itemTitle,
        b.variantName,
        b.customerName,
        b.customerEmail,
        b.sankalpData?.devoteeName ?? "",
        b.sankalpData?.gotra ?? "",
        b.assignedStaffName ?? "",
      ];
      return fields.some((f) => f.toLowerCase().includes(q));
    });
  }, [archetypeFilter, bookings, canAssignStaff, searchQuery, staffFilter, statusFilter]);

  const groupedByDate = React.useMemo(() => {
    const groups = new Map<string, RitualOpsBookingDto[]>();
    for (const booking of filteredBookings) {
      const dateKey =
        booking.slotDate ??
        (booking.scheduledAt
          ? new Date(booking.scheduledAt).toLocaleDateString("en-CA", {
              timeZone: "Asia/Kolkata",
            })
          : "UNSCHEDULED");
      const list = groups.get(dateKey) ?? [];
      list.push(booking);
      groups.set(dateKey, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => {
      if (a === "UNSCHEDULED") return 1;
      if (b === "UNSCHEDULED") return -1;
      return a.localeCompare(b);
    });
  }, [filteredBookings]);

  const stats = React.useMemo(() => {
    let scheduled = 0;
    let inProgress = 0;
    let completed = 0;
    let unassigned = 0;
    for (const b of bookings) {
      if (b.status === "SCHEDULED" || b.status === "ASSIGNED") scheduled += 1;
      if (b.status === "IN_PROGRESS") inProgress += 1;
      if (b.status === "COMPLETED") completed += 1;
      if (!b.assignedStaffId && b.status !== "CANCELLED" && b.status !== "COMPLETED") {
        unassigned += 1;
      }
    }
    return { total: bookings.length, scheduled, inProgress, completed, unassigned };
  }, [bookings]);

  function updateDraft(bookingId: string, patch: Partial<BookingDraft>) {
    setDrafts((prev) => {
      const existing = prev[bookingId];
      if (!existing) return prev;
      return { ...prev, [bookingId]: { ...existing, ...patch } };
    });
    setCardFeedback((prev) => {
      if (!prev[bookingId]) return prev;
      const next = { ...prev };
      delete next[bookingId];
      return next;
    });
  }

  async function handleSaveAssignment(booking: RitualOpsBookingDto) {
    const draft = drafts[booking.id] ?? draftFromBooking(booking);
    setSavingId(booking.id);
    setCardFeedback((prev) => {
      const next = { ...prev };
      delete next[booking.id];
      return next;
    });

    try {
      const payloadBody: Record<string, unknown> = {
        status: draft.status,
        livestreamUrl: draft.livestreamUrl.trim() || null,
        recordingUrl: draft.recordingUrl.trim() || null,
      };
      if (canAssignStaff) {
        payloadBody.assignedStaffId = draft.assignedStaffId || null;
      }

      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(booking.id)}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });

      const payload = (await res.json().catch(() => null)) as {
        booking?: RitualOpsBookingDto;
        error?: string;
      } | null;

      if (!res.ok || !payload?.booking) {
        throw new Error(payload?.error ?? "Failed to update booking.");
      }

      const updated = payload.booking;
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setDrafts((prev) => ({ ...prev, [updated.id]: draftFromBooking(updated) }));
      setCardFeedback((prev) => ({
        ...prev,
        [updated.id]: {
          type: "success",
          message: "Saved assignment, status & ritual links.",
        },
      }));
    } catch (err) {
      setCardFeedback((prev) => ({
        ...prev,
        [booking.id]: {
          type: "error",
          message: err instanceof Error ? err.message : "Failed to save changes.",
        },
      }));
    } finally {
      setSavingId(null);
    }
  }

  function handleDeliverableUploaded(updatedBooking: RitualOpsBookingDto) {
    setBookings((prev) => prev.map((b) => (b.id === updatedBooking.id ? updatedBooking : b)));
    setDrafts((prev) => ({ ...prev, [updatedBooking.id]: draftFromBooking(updatedBooking) }));
  }

  function toggleDeliverables(bookingId: string) {
    setExpandedDeliverables((prev) => ({ ...prev, [bookingId]: !prev[bookingId] }));
  }

  function renderBookingCard(booking: RitualOpsBookingDto) {
    const draft = drafts[booking.id] ?? draftFromBooking(booking);
    const feedback = cardFeedback[booking.id];
    const isExpanded = Boolean(expandedDeliverables[booking.id]);
    const isSaving = savingId === booking.id;
    const isPuja = booking.archetype === "PUJA_RITUAL";

    const allowedStatusOptions: RitualBookingStatus[] = canAssignStaff
      ? [...ALL_STATUSES]
      : Array.from(new Set<RitualBookingStatus>([booking.status, ...STAFF_PROGRESS_STATUSES]));

    return (
      <Card
        key={booking.id}
        className="overflow-hidden border-sand-border bg-surface p-0 transition-shadow hover:shadow-sm"
      >
        {/* Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-border bg-sand/55 px-5 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md border border-saffron/25 bg-saffron-soft px-2.5 py-0.5 font-mono text-xs font-bold text-saffron">
              {booking.bookingCode}
            </span>
            <Badge variant={isPuja ? "saffron" : "trust"}>
              {isPuja ? (
                <>
                  <Flame className="h-3 w-3" /> Puja Ritual
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3" /> Consultation
                </>
              )}
            </Badge>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                booking.status
              )}`}
            >
              {STATUS_LABELS[booking.status]}
            </span>
            <span className="text-xs text-ink-muted">Order #{booking.orderNumber}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink">
            <Clock className="h-3.5 w-3.5 text-saffron" />
            <span>{formatIstSlot(booking)}</span>
            {booking.muhuratLabel ? (
              <Badge variant="neutral" className="text-[11px]">
                {booking.muhuratLabel}
              </Badge>
            ) : null}
          </div>
        </div>

        {/* Main Content */}
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left: Ritual + Sankalp / Birth Info */}
            <div className="space-y-3 lg:col-span-6">
              <div>
                <h3 className="font-serif text-lg font-bold text-ink">{booking.itemTitle}</h3>
                <p className="text-xs font-medium text-ink-muted">
                  Tier: {booking.variantName} · Devotee Account: {booking.customerName} (
                  {booking.customerEmail}
                  {booking.customerPhone ? ` · ${booking.customerPhone}` : ""})
                </p>
              </div>

              {booking.sankalpData ? (
                <div className="rounded-lg border border-sand-border bg-canvas/80 p-3 text-xs">
                  <p className="mb-1.5 font-semibold uppercase tracking-wider text-saffron">
                    Sankalp Details
                  </p>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    <p className="text-ink">
                      <span className="font-semibold text-ink-muted">Devotee:</span>{" "}
                      {booking.sankalpData.devoteeName}
                    </p>
                    <p className="text-ink">
                      <span className="font-semibold text-ink-muted">Gotra:</span>{" "}
                      {booking.sankalpData.gotra}
                      {booking.sankalpData.gotraNotKnown ? " (Kashyap)" : ""}
                    </p>
                    {booking.sankalpData.nakshatra ? (
                      <p className="text-ink">
                        <span className="font-semibold text-ink-muted">Nakshatra:</span>{" "}
                        {booking.sankalpData.nakshatra}
                      </p>
                    ) : null}
                    {booking.sankalpData.preferredLanguage ? (
                      <p className="text-ink">
                        <span className="font-semibold text-ink-muted">Language:</span>{" "}
                        {booking.sankalpData.preferredLanguage}
                      </p>
                    ) : null}
                  </div>
                  {booking.sankalpData.sankalpIntention ? (
                    <p className="mt-1.5 text-ink">
                      <span className="font-semibold text-ink-muted">Intention:</span>{" "}
                      {booking.sankalpData.sankalpIntention}
                    </p>
                  ) : null}
                  {booking.sankalpData.familyMembers &&
                  booking.sankalpData.familyMembers.length > 0 ? (
                    <p className="mt-1 text-ink-muted">
                      + {booking.sankalpData.familyMembers.length} family member(s):{" "}
                      {booking.sankalpData.familyMembers
                        .map((m) => `${m.name} (${m.relation})`)
                        .join(", ")}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {booking.astrologyData &&
              (booking.astrologyData.dob ||
                booking.astrologyData.pob ||
                booking.astrologyData.notes) ? (
                <div className="rounded-lg border border-sand-border bg-canvas/80 p-3 text-xs">
                  <p className="mb-1.5 font-semibold uppercase tracking-wider text-teal-trust">
                    Consultation Birth &amp; Chart Intake
                  </p>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {booking.astrologyData.dob ? (
                      <p className="text-ink">
                        <span className="font-semibold text-ink-muted">DOB:</span>{" "}
                        {booking.astrologyData.dob}
                      </p>
                    ) : null}
                    {booking.astrologyData.tob ? (
                      <p className="text-ink">
                        <span className="font-semibold text-ink-muted">TOB:</span>{" "}
                        {booking.astrologyData.tob} ({booking.astrologyData.timezone ?? "IST"})
                      </p>
                    ) : null}
                    {booking.astrologyData.pob ? (
                      <p className="text-ink sm:col-span-2">
                        <span className="font-semibold text-ink-muted">POB:</span>{" "}
                        {booking.astrologyData.pob}
                      </p>
                    ) : null}
                  </div>
                  {booking.astrologyData.notes ? (
                    <p className="mt-1.5 text-ink">
                      <span className="font-semibold text-ink-muted">Notes:</span>{" "}
                      {booking.astrologyData.notes}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Right: Assignment, Status & Stream Controls */}
            <div className="space-y-3 rounded-xl border border-sand-border bg-canvas/50 p-4 lg:col-span-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor={`staff-${booking.id}`} className="text-xs text-ink-muted">
                    Assigned Pandit / Astrologer
                  </Label>
                  {canAssignStaff ? (
                    <select
                      id={`staff-${booking.id}`}
                      value={draft.assignedStaffId}
                      onChange={(e) => updateDraft(booking.id, { assignedStaffId: e.target.value })}
                      className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
                    >
                      <option value="">Unassigned</option>
                      {staff.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} ({member.role})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex h-10 items-center gap-2 rounded-lg border border-sand-border bg-surface px-3 text-sm font-medium text-ink">
                      <UserCheck className="h-4 w-4 text-teal-trust" />
                      <span>{booking.assignedStaffName ?? "Assigned to You"}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor={`status-${booking.id}`} className="text-xs text-ink-muted">
                    Ritual Status
                  </Label>
                  <select
                    id={`status-${booking.id}`}
                    value={draft.status}
                    onChange={(e) =>
                      updateDraft(booking.id, {
                        status: e.target.value as RitualBookingStatus,
                      })
                    }
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
                  >
                    {allowedStatusOptions.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label
                    htmlFor={`live-${booking.id}`}
                    className="inline-flex items-center gap-1 text-xs text-ink-muted"
                  >
                    <Radio className="h-3 w-3 text-saffron" /> Livestream URL
                  </Label>
                  <Input
                    id={`live-${booking.id}`}
                    type="url"
                    value={draft.livestreamUrl}
                    onChange={(e) => updateDraft(booking.id, { livestreamUrl: e.target.value })}
                    placeholder="https://youtube.com/live/..."
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor={`rec-${booking.id}`}
                    className="inline-flex items-center gap-1 text-xs text-ink-muted"
                  >
                    <Video className="h-3 w-3 text-saffron" /> Recording URL
                  </Label>
                  <Input
                    id={`rec-${booking.id}`}
                    type="url"
                    value={draft.recordingUrl}
                    onChange={(e) => updateDraft(booking.id, { recordingUrl: e.target.value })}
                    placeholder="https://youtu.be/... or Drive link"
                  />
                </div>
              </div>

              {feedback ? (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                    feedback.type === "success"
                      ? "border-teal-trust/30 bg-teal-soft text-teal-trust"
                      : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  {feedback.message}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => toggleDeliverables(booking.id)}
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  Deliverables ({booking.deliverables.length})
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleSaveAssignment(booking)}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" /> Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Expandable Deliverable Uploader Panel */}
          {isExpanded ? (
            <DeliverableUploader
              bookingId={booking.id}
              bookingCode={booking.bookingCode}
              currentStatus={booking.status}
              existingDeliverables={booking.deliverables}
              canDirectUpload={canAssignStaff}
              onUploaded={({ booking: updatedBooking }) =>
                handleDeliverableUploaded(updatedBooking)
              }
            />
          ) : null}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Scoped Role Notice */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-ink">
            Ritual Calendar &amp; Pandit Operations
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Coordinate scheduled IST Muhurat slots, assign Pandits &amp; Astrologers, manage
            livestream links, and deliver Puja media.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isStaffScoped ? (
            <Badge variant="trust" className="py-1 text-xs">
              <ShieldCheck className="h-3.5 w-3.5" /> Scoped to Your Assigned Rituals
            </Badge>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchBookings()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-sand-border bg-surface p-4">
          <p className="text-xs font-medium text-ink-muted">Total Visible Bookings</p>
          <p className="mt-1 font-serif text-2xl font-bold text-ink">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-sand-border bg-surface p-4">
          <p className="text-xs font-medium text-ink-muted">Upcoming / Scheduled</p>
          <p className="mt-1 font-serif text-2xl font-bold text-saffron">{stats.scheduled}</p>
        </div>
        <div className="rounded-xl border border-sand-border bg-surface p-4">
          <p className="text-xs font-medium text-ink-muted">
            {canAssignStaff ? "Needs Assignment" : "In Progress"}
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-gold">
            {canAssignStaff ? stats.unassigned : stats.inProgress}
          </p>
        </div>
        <div className="rounded-xl border border-sand-border bg-surface p-4">
          <p className="text-xs font-medium text-ink-muted">Completed Rituals</p>
          <p className="mt-1 font-serif text-2xl font-bold text-teal-trust">{stats.completed}</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search booking code, devotee, Gotra, ritual..."
              className="pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
            >
              <option value="ALL">All Statuses</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by archetype"
              value={archetypeFilter}
              onChange={(e) => setArchetypeFilter(e.target.value as "ALL" | BookingArchetype)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
            >
              <option value="ALL">All Types</option>
              <option value="PUJA_RITUAL">Puja Rituals</option>
              <option value="CONSULTATION">Consultations</option>
            </select>
          </div>

          {canAssignStaff ? (
            <div className="md:col-span-2">
              <select
                aria-label="Filter by assigned staff"
                value={staffFilter}
                onChange={(e) => setStaffFilter(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
              >
                <option value="ALL">All Staff</option>
                <option value="UNASSIGNED">Unassigned Only</option>
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div
            className={`flex items-center justify-end gap-1 rounded-lg border border-sand-border bg-canvas p-1 ${
              canAssignStaff ? "md:col-span-2" : "md:col-span-4"
            }`}
          >
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "calendar"
                  ? "bg-surface text-saffron shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" /> By Date
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "list"
                  ? "bg-surface text-saffron shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
        </div>
      </Card>

      {/* Error State */}
      {loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </div>
      ) : null}

      {/* Loading / Empty / Bookings Content */}
      {loading && bookings.length === 0 ? (
        <Card className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-saffron" /> Loading ritual schedule...
        </Card>
      ) : filteredBookings.length === 0 ? (
        <Card className="py-12 text-center">
          <Calendar className="mx-auto h-9 w-9 text-saffron/60" />
          <h3 className="mt-3 font-serif text-lg font-bold text-ink">
            No matching ritual bookings
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            {isStaffScoped
              ? "You currently have no assigned rituals matching these filters."
              : "Try adjusting your status, archetype, or search filters."}
          </p>
        </Card>
      ) : viewMode === "calendar" ? (
        <div className="space-y-6">
          {groupedByDate.map(([dateKey, items]) => (
            <section key={dateKey} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-saffron-soft text-saffron">
                  <CalendarDays className="h-4 w-4" />
                </div>
                <h3 className="font-serif text-base font-bold text-ink">
                  {dateKey === "UNSCHEDULED"
                    ? "Unscheduled / Pending Devotee Intake"
                    : `${dateKey} (IST Schedule)`}
                </h3>
                <Badge variant="neutral">
                  {items.length} {items.length === 1 ? "ritual" : "rituals"}
                </Badge>
              </div>
              <div className="space-y-4">{items.map(renderBookingCard)}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">{filteredBookings.map(renderBookingCard)}</div>
      )}

      {/* Subtle footer note */}
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-teal-trust" /> All assignments, status
          transitions, and deliverable uploads are recorded in the immutable admin audit log.
        </span>
      </div>
    </div>
  );
}
