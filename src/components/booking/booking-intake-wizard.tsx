"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Sparkles,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type {
  AstrologyConsultationPayload,
  ChartStyle,
  SankalpDataPayload,
} from "@/db/schema/booking";
import type { AddressSnapshot } from "@/db/schema/commerce";
import { CHART_STYLES } from "@/modules/astrology/astrology.types";
import {
  type MuhuratSlotDto,
  type RitualBookingDto,
  type SubmitBookingIntakeInput,
} from "@/modules/booking/booking.types";
import { INDIAN_STATES } from "@/modules/checkout/checkout.types";
import { MuhuratSlotPicker } from "./muhurat-slot-picker";
import {
  createInitialSankalpData,
  SankalpForm,
  type SavedSankalpProfileOption,
} from "./sankalp-form";
import { VastuFloorplanUploader } from "./vastu-floorplan-uploader";

export interface BookingIntakeWizardProps {
  booking: RitualBookingDto;
  initialSlots?: MuhuratSlotDto[];
  savedProfiles?: SavedSankalpProfileOption[];
  onCompleted?: (updated: RitualBookingDto) => void;
  className?: string;
}

const CONSULTATION_TIMEZONES = [
  { value: "Asia/Kolkata", label: "India Standard Time (IST — Asia/Kolkata)" },
  { value: "America/New_York", label: "US Eastern (America/New_York)" },
  { value: "America/Chicago", label: "US Central (America/Chicago)" },
  { value: "America/Los_Angeles", label: "US Pacific (America/Los_Angeles)" },
  { value: "Europe/London", label: "United Kingdom (Europe/London)" },
  { value: "Australia/Sydney", label: "Australia Eastern (Australia/Sydney)" },
  { value: "Asia/Dubai", label: "UAE (Asia/Dubai)" },
  { value: "Asia/Singapore", label: "Singapore (Asia/Singapore)" },
  { value: "America/Toronto", label: "Canada Eastern (America/Toronto)" },
  { value: "Pacific/Auckland", label: "New Zealand (Pacific/Auckland)" },
] as const;

type WizardStepId = "slot" | "details" | "prasadam" | "confirm";

function isVastuBooking(booking: RitualBookingDto): boolean {
  const haystack =
    `${booking.itemTitle} ${booking.itemSlug ?? ""} ${booking.variantName}`.toLowerCase();
  return haystack.includes("vastu") || Boolean(booking.vastuFloorplanKey);
}

function formatSlotSummary(slot: MuhuratSlotDto): string {
  const dt = new Date(`${slot.slotDate}T12:00:00+05:30`);
  const dateLabel = Number.isNaN(dt.getTime())
    ? slot.slotDate
    : new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(dt);
  return `${dateLabel} · ${slot.startTimeIst}–${slot.endTimeIst} IST`;
}

export function BookingIntakeWizard({
  booking: initialBooking,
  initialSlots,
  savedProfiles,
  onCompleted,
  className,
}: BookingIntakeWizardProps) {
  const [booking, setBooking] = React.useState<RitualBookingDto>(initialBooking);
  const isPuja = booking.archetype === "PUJA_RITUAL";
  const isVastu = !isPuja && isVastuBooking(booking);

  const steps: ReadonlyArray<{ id: WizardStepId; label: string }> = React.useMemo(
    () =>
      isPuja
        ? [
            { id: "slot", label: "Muhurat Slot" },
            { id: "details", label: "Sankalp Details" },
            { id: "prasadam", label: "Prasadam Delivery" },
            { id: "confirm", label: "Confirm" },
          ]
        : [
            { id: "slot", label: "Consultation Slot" },
            {
              id: "details",
              label: isVastu ? "Vastu & Birth Details" : "Birth & Consultation Details",
            },
            { id: "confirm", label: "Confirm" },
          ],
    [isPuja, isVastu]
  );

  const [stepIndex, setStepIndex] = React.useState<number>(0);
  const [confirmed, setConfirmed] = React.useState<boolean>(
    booking.status !== "PENDING_INTAKE" && Boolean(booking.muhuratSlot)
  );

  // Step 1: Muhurat Slot
  const [selectedSlot, setSelectedSlot] = React.useState<MuhuratSlotDto | null>(
    booking.muhuratSlot
  );
  const [slotsRefreshKey, setSlotsRefreshKey] = React.useState<number>(0);

  // Step 2a: Puja Sankalp
  const [sankalp, setSankalp] = React.useState<SankalpDataPayload>(() =>
    createInitialSankalpData(booking.sankalpData ?? undefined)
  );

  // Step 2b: Consultation (Astrology + optional/primary Vastu)
  const [astrology, setAstrology] = React.useState<AstrologyConsultationPayload>(() => ({
    dob: booking.astrologyData?.dob ?? "",
    tob: booking.astrologyData?.tob ?? "",
    pob: booking.astrologyData?.pob ?? "",
    timezone: booking.astrologyData?.timezone ?? "Asia/Kolkata",
    chartStyle: booking.astrologyData?.chartStyle ?? "NORTH_INDIAN",
    questions: booking.astrologyData?.questions ?? [""],
    notes: booking.astrologyData?.notes ?? "",
  }));
  const [vastuFloorplanKey, setVastuFloorplanKey] = React.useState<string | null>(
    booking.vastuFloorplanKey
  );
  const [vastuNotes, setVastuNotes] = React.useState<string>(booking.vastuNotes ?? "");
  const [showVastuSection, setShowVastuSection] = React.useState<boolean>(
    isVastu || Boolean(booking.vastuFloorplanKey) || Boolean(booking.vastuNotes)
  );

  // Step 3: Prasadam delivery (for Pujas)
  const [includePrasadam, setIncludePrasadam] = React.useState<boolean>(
    Boolean(booking.prasadamAddressSnapshot)
  );
  const [prasadamAddress, setPrasadamAddress] = React.useState<AddressSnapshot>(() => ({
    fullName: booking.prasadamAddressSnapshot?.fullName ?? booking.sankalpData?.devoteeName ?? "",
    phone: booking.prasadamAddressSnapshot?.phone ?? "",
    line1: booking.prasadamAddressSnapshot?.line1 ?? "",
    line2: booking.prasadamAddressSnapshot?.line2 ?? "",
    city: booking.prasadamAddressSnapshot?.city ?? "",
    stateCode: booking.prasadamAddressSnapshot?.stateCode ?? "DL",
    postalCode: booking.prasadamAddressSnapshot?.postalCode ?? "",
    countryCode: booking.prasadamAddressSnapshot?.countryCode ?? "IN",
  }));

  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [slotFullAlert, setSlotFullAlert] = React.useState<string | null>(null);

  const currentStep = steps[stepIndex] ?? steps[0]!;

  function validateStep(stepId: WizardStepId): string | null {
    if (stepId === "slot") {
      if (!selectedSlot) {
        return "Please select an available Muhurat slot to continue.";
      }
      return null;
    }

    if (stepId === "details") {
      if (isPuja) {
        if (!sankalp.devoteeName.trim()) {
          return "Participant's full name is required for the Sankalp.";
        }
        if (!sankalp.gotraNotKnown && !sankalp.gotra.trim()) {
          return "Please enter your Gotra or check the Kashyap Gotra option.";
        }
        if (!booking.requiresSinglePersonSankalp && sankalp.familyMembers) {
          for (let i = 0; i < sankalp.familyMembers.length; i++) {
            const member = sankalp.familyMembers[i];
            if (member && !member.name.trim()) {
              return `Please enter a name for Family Member #${i + 1} or remove the blank row.`;
            }
          }
        }
      } else {
        if (!isVastu) {
          if (astrology.dob && !/^\d{4}-\d{2}-\d{2}$/.test(astrology.dob.trim())) {
            return "Date of birth must be in YYYY-MM-DD format.";
          }
          if (astrology.tob && !/^\d{2}:\d{2}$/.test(astrology.tob.trim())) {
            return "Time of birth must be in 24-hour HH:MM format.";
          }
        }
      }
      return null;
    }

    if (stepId === "prasadam" && includePrasadam) {
      if (prasadamAddress.fullName.trim().length < 2) {
        return "Please enter recipient's full name for Prasadam delivery.";
      }
      if (prasadamAddress.phone.trim().length < 7) {
        return "Please enter a valid contact phone number for Prasadam delivery.";
      }
      if (prasadamAddress.line1.trim().length < 3) {
        return "Please enter street / house address line 1 for Prasadam delivery.";
      }
      if (prasadamAddress.city.trim().length < 2) {
        return "Please enter the city for Prasadam delivery.";
      }
      if (prasadamAddress.postalCode.trim().length < 3) {
        return "Please enter the postal / PIN code for Prasadam delivery.";
      }
    }

    return null;
  }

  function handleNext() {
    setError(null);
    const validationError = validateStep(currentStep.id);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSlotFullAlert(null);
    // Sync prasadam full name if blank when entering prasadam step
    if (
      isPuja &&
      steps[stepIndex + 1]?.id === "prasadam" &&
      !prasadamAddress.fullName.trim() &&
      sankalp.devoteeName.trim()
    ) {
      setPrasadamAddress((prev) => ({
        ...prev,
        fullName: sankalp.devoteeName.trim(),
      }));
    }
    setStepIndex((idx) => Math.min(steps.length - 1, idx + 1));
  }

  function handleBack() {
    setError(null);
    setStepIndex((idx) => Math.max(0, idx - 1));
  }

  async function handleConfirmSubmit() {
    setError(null);
    setSlotFullAlert(null);

    for (const s of steps) {
      if (s.id === "confirm") continue;
      const errMsg = validateStep(s.id);
      if (errMsg) {
        setError(errMsg);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: SubmitBookingIntakeInput = {
        muhuratSlotId: selectedSlot?.id,
      };

      if (isPuja) {
        const cleanedFamily = booking.requiresSinglePersonSankalp
          ? []
          : (sankalp.familyMembers ?? [])
              .filter((m) => m.name.trim().length > 0)
              .map((m) => ({
                name: m.name.trim(),
                relation: m.relation.trim() || "Relative",
                gotra: m.gotra?.trim() || undefined,
                nakshatra: m.nakshatra?.trim() || undefined,
              }));

        payload.sankalpData = {
          devoteeName: sankalp.devoteeName.trim(),
          gotra: sankalp.gotraNotKnown ? "Kashyap" : sankalp.gotra.trim(),
          gotraNotKnown: Boolean(sankalp.gotraNotKnown),
          relation: (sankalp.relation ?? "Self") as NonNullable<
            SubmitBookingIntakeInput["sankalpData"]
          >["relation"],
          placeOfBirth: sankalp.placeOfBirth?.trim() || undefined,
          currentLocation: sankalp.sameLocation
            ? sankalp.placeOfBirth?.trim() || undefined
            : sankalp.currentLocation?.trim() || undefined,
          sameLocation: Boolean(sankalp.sameLocation),
          nakshatra: sankalp.nakshatra?.trim() || undefined,
          rashi: sankalp.rashi?.trim() || undefined,
          sankalpIntention: sankalp.sankalpIntention?.trim() || undefined,
          preferredLanguage: sankalp.preferredLanguage?.trim() || undefined,
          familyMembers: cleanedFamily.length > 0 ? cleanedFamily : undefined,
        };

        payload.prasadamAddress = includePrasadam
          ? {
              fullName: prasadamAddress.fullName.trim(),
              phone: prasadamAddress.phone.trim(),
              line1: prasadamAddress.line1.trim(),
              line2: prasadamAddress.line2?.trim() || undefined,
              city: prasadamAddress.city.trim(),
              stateCode: prasadamAddress.stateCode.trim(),
              postalCode: prasadamAddress.postalCode.trim(),
              countryCode: prasadamAddress.countryCode.trim().toUpperCase() || "IN",
            }
          : null;
      } else {
        const cleanedQuestions = (astrology.questions ?? [])
          .map((q) => q.trim())
          .filter((q) => q.length > 0)
          .slice(0, 5);

        payload.astrologyData = {
          dob: astrology.dob?.trim() || undefined,
          tob: astrology.tob?.trim() || undefined,
          pob: astrology.pob?.trim() || undefined,
          timezone: astrology.timezone?.trim() || "Asia/Kolkata",
          chartStyle: (astrology.chartStyle ?? "NORTH_INDIAN") as ChartStyle,
          questions: cleanedQuestions.length > 0 ? cleanedQuestions : undefined,
          notes: astrology.notes?.trim() || undefined,
        };

        if (vastuFloorplanKey) {
          payload.vastuFloorplanKey = vastuFloorplanKey;
        }
        if (vastuNotes.trim()) {
          payload.vastuNotes = vastuNotes.trim();
        }
      }

      const res = await fetch(`/api/bookings/${encodeURIComponent(booking.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        code?: string;
        error?: string;
        booking?: RitualBookingDto;
        data?: RitualBookingDto;
      } | null;

      if (res.status === 409 || json?.code === "SLOT_FULL") {
        setSelectedSlot(null);
        setSlotsRefreshKey((k) => k + 1);
        setSlotFullAlert(
          json?.error ??
            "The Muhurat slot you selected was just filled by another devotee. Live slot availability has been refreshed — please choose another open slot."
        );
        setStepIndex(0);
        return;
      }

      if (!res.ok) {
        throw new Error(json?.error ?? "Unable to save booking details. Please try again.");
      }

      const updated: RitualBookingDto = json?.booking ??
        json?.data ?? {
          ...booking,
          status: "SCHEDULED",
          muhuratSlot: selectedSlot,
          sankalpData: payload.sankalpData ?? booking.sankalpData,
          astrologyData: payload.astrologyData ?? booking.astrologyData,
          prasadamAddressSnapshot:
            payload.prasadamAddress !== undefined
              ? payload.prasadamAddress
              : booking.prasadamAddressSnapshot,
          vastuFloorplanKey: payload.vastuFloorplanKey ?? booking.vastuFloorplanKey,
          vastuNotes: payload.vastuNotes ?? booking.vastuNotes,
        };

      setBooking(updated);
      setConfirmed(true);
      onCompleted?.(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save booking details. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleUpdateQuestion(idx: number, val: string) {
    const current = astrology.questions ?? [""];
    const next = current.map((q, i) => (i === idx ? val : q));
    setAstrology((prev) => ({ ...prev, questions: next }));
  }

  function handleAddQuestion() {
    const current = astrology.questions ?? [];
    if (current.length >= 5) return;
    setAstrology((prev) => ({ ...prev, questions: [...current, ""] }));
  }

  function handleRemoveQuestion(idx: number) {
    const current = astrology.questions ?? [];
    setAstrology((prev) => ({
      ...prev,
      questions: current.filter((_, i) => i !== idx),
    }));
  }

  if (confirmed) {
    return (
      <Card className={cn("overflow-hidden p-0", className)}>
        <div className="border-b border-teal-trust/20 bg-teal-soft/75 px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-trust text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <Badge variant="trust" className="mb-1.5">
                  Booking Confirmed · {booking.status.replace(/_/g, " ")}
                </Badge>
                <h2 className="font-serif text-xl font-bold text-ink">{booking.itemTitle}</h2>
                <p className="text-sm text-ink-muted">
                  {booking.variantName} · Order #{booking.orderNumber}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Booking Code
              </p>
              <p className="font-mono text-sm font-bold text-saffron">{booking.bookingCode}</p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {booking.muhuratSlot ? (
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <Calendar className="h-4 w-4 text-saffron" />
                  <span>Scheduled Muhurat</span>
                </div>
                <p className="mt-1.5 font-semibold text-ink">
                  {formatSlotSummary(booking.muhuratSlot)}
                </p>
                {booking.muhuratSlot.muhuratLabel ? (
                  <Badge variant="saffron" className="mt-2">
                    <Sparkles className="h-3 w-3 text-gold" />
                    {booking.muhuratSlot.muhuratLabel}
                  </Badge>
                ) : null}
              </div>
            ) : null}

            {booking.sankalpData ? (
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <Sparkles className="h-4 w-4 text-saffron" />
                  <span>Sankalp Details</span>
                </div>
                <p className="mt-1.5 font-semibold text-ink">{booking.sankalpData.devoteeName}</p>
                <p className="text-xs text-ink-muted">
                  Gotra: <strong className="text-ink">{booking.sankalpData.gotra}</strong>
                  {booking.sankalpData.relation
                    ? ` · For ${booking.sankalpData.relation === "Self" ? "Myself (Self)" : booking.sankalpData.relation}`
                    : ""}
                </p>
                {booking.sankalpData.familyMembers &&
                booking.sankalpData.familyMembers.length > 0 ? (
                  <p className="mt-1 text-xs text-ink-muted">
                    +{booking.sankalpData.familyMembers.length} family{" "}
                    {booking.sankalpData.familyMembers.length === 1 ? "member" : "members"}
                  </p>
                ) : null}
              </div>
            ) : null}

            {booking.astrologyData && (booking.astrologyData.dob || booking.astrologyData.pob) ? (
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <Compass className="h-4 w-4 text-saffron" />
                  <span>Birth Chart Details</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  {[booking.astrologyData.dob, booking.astrologyData.tob]
                    .filter(Boolean)
                    .join(" · ") || "Submitted"}
                </p>
                {booking.astrologyData.pob ? (
                  <p className="text-xs text-ink-muted">
                    {booking.astrologyData.pob} ({booking.astrologyData.timezone ?? "Asia/Kolkata"})
                  </p>
                ) : null}
              </div>
            ) : null}

            {booking.prasadamAddressSnapshot ? (
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <Truck className="h-4 w-4 text-saffron" />
                  <span>Prasadam Delivery</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  {booking.prasadamAddressSnapshot.fullName}
                </p>
                <p className="text-xs text-ink-muted">
                  {booking.prasadamAddressSnapshot.line1}
                  {booking.prasadamAddressSnapshot.line2
                    ? `, ${booking.prasadamAddressSnapshot.line2}`
                    : ""}
                  , {booking.prasadamAddressSnapshot.city},{" "}
                  {booking.prasadamAddressSnapshot.stateCode}{" "}
                  {booking.prasadamAddressSnapshot.postalCode}
                </p>
              </div>
            ) : null}

            {booking.vastuFloorplanKey ? (
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <MapPin className="h-4 w-4 text-saffron" />
                  <span>Vastu Floorplan</span>
                </div>
                <Badge variant="trust" className="mt-2">
                  Floorplan Attached
                </Badge>
                {booking.vastuNotes ? (
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">{booking.vastuNotes}</p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-border pt-4">
            <p className="text-xs text-ink-muted">
              A confirmation email with your sacred Muhurat schedule and Panditji assignment updates
              will be sent to your registered email.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {booking.livestreamUrl ? (
                <a
                  href={booking.livestreamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-saffron px-3.5 text-xs font-semibold text-white hover:bg-saffron-hover"
                >
                  Join Livestream
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {booking.status === "SCHEDULED" || booking.status === "PENDING_INTAKE" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setConfirmed(false);
                    setStepIndex(0);
                  }}
                >
                  Edit Details
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("overflow-hidden p-0", className)}>
      {/* Header + Progress Stepper */}
      <div className="border-b border-sand-border bg-sand/40 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="saffron">
                {isPuja ? "Vedic Puja Sankalp" : "Sacred Consultation"}
              </Badge>
              <span className="font-mono text-xs font-semibold text-ink-muted">
                {booking.bookingCode}
              </span>
            </div>
            <h2 className="mt-1.5 font-serif text-xl font-bold text-ink">{booking.itemTitle}</h2>
            <p className="text-xs text-ink-muted">
              {booking.variantName} · Order #{booking.orderNumber}
            </p>
          </div>
        </div>

        <ol className="mt-5 grid gap-2 sm:grid-cols-3 md:grid-cols-4">
          {steps.map((step, idx) => {
            const isComplete = idx < stepIndex;
            const isCurrent = idx === stepIndex;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={idx > stepIndex || submitting}
                  onClick={() => {
                    if (idx < stepIndex) {
                      setError(null);
                      setStepIndex(idx);
                    }
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors",
                    isCurrent
                      ? "border-saffron bg-surface text-saffron shadow-xs"
                      : isComplete
                        ? "cursor-pointer border-teal-trust/30 bg-teal-soft/60 text-teal-trust"
                        : "cursor-default border-sand-border/70 bg-surface/50 text-ink-muted"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      isCurrent
                        ? "bg-saffron text-white"
                        : isComplete
                          ? "bg-teal-trust text-white"
                          : "bg-sand text-ink-muted"
                    )}
                  >
                    {isComplete ? <Check className="h-3 w-3" /> : idx + 1}
                  </span>
                  <span className="truncate">{step.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step Body */}
      <div className="space-y-6 p-6">
        {slotFullAlert ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-gold/40 bg-saffron-soft p-4 text-sm text-ink">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-saffron" />
            <div>
              <p className="font-semibold text-saffron">Selected Slot Just Filled</p>
              <p className="mt-0.5 text-xs text-ink-muted">{slotFullAlert}</p>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {currentStep.id === "slot" ? (
          <MuhuratSlotPicker
            archetype={booking.archetype}
            selectedSlotId={selectedSlot?.id ?? null}
            onSelect={(slot) => {
              setSelectedSlot(slot);
              setError(null);
              setSlotFullAlert(null);
            }}
            initialSlots={initialSlots}
            refreshKey={slotsRefreshKey}
            disabled={submitting}
          />
        ) : null}

        {currentStep.id === "details" && isPuja ? (
          <SankalpForm
            value={sankalp}
            onChange={setSankalp}
            singlePersonMode={booking.requiresSinglePersonSankalp}
            savedProfiles={savedProfiles}
            disabled={submitting}
          />
        ) : null}

        {currentStep.id === "details" && !isPuja ? (
          <div className="space-y-6">
            {/* Birth Details for Astrology Consultation */}
            <div className="space-y-4 rounded-xl border border-sand-border bg-surface p-5">
              <div>
                <h3 className="font-serif text-base font-bold text-ink">
                  Birth Details for Chart Preparation
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Share accurate birth details so our Jyotish Acharya prepares your Divisional
                  Charts and Dasha ahead of the session.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="consult-dob">Date of Birth</Label>
                  <Input
                    id="consult-dob"
                    type="date"
                    disabled={submitting}
                    value={astrology.dob ?? ""}
                    onChange={(e) => setAstrology((prev) => ({ ...prev, dob: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="consult-tob">Time of Birth (24h)</Label>
                  <Input
                    id="consult-tob"
                    type="time"
                    disabled={submitting}
                    value={astrology.tob ?? ""}
                    onChange={(e) => setAstrology((prev) => ({ ...prev, tob: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="consult-pob">Place of Birth</Label>
                  <Input
                    id="consult-pob"
                    type="text"
                    maxLength={150}
                    disabled={submitting}
                    placeholder="City, State, Country"
                    value={astrology.pob ?? ""}
                    onChange={(e) => setAstrology((prev) => ({ ...prev, pob: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="consult-tz">Birth Timezone</Label>
                  <select
                    id="consult-tz"
                    disabled={submitting}
                    value={astrology.timezone ?? "Asia/Kolkata"}
                    onChange={(e) =>
                      setAstrology((prev) => ({ ...prev, timezone: e.target.value }))
                    }
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                  >
                    {CONSULTATION_TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Preferred Kundli Chart Style</Label>
                <div className="inline-flex rounded-lg border border-sand-border bg-sand/40 p-1">
                  {CHART_STYLES.map((style) => {
                    const active = (astrology.chartStyle ?? "NORTH_INDIAN") === style;
                    return (
                      <button
                        key={style}
                        type="button"
                        disabled={submitting}
                        onClick={() => setAstrology((prev) => ({ ...prev, chartStyle: style }))}
                        className={cn(
                          "rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                          active
                            ? "bg-saffron text-white shadow-xs"
                            : "text-ink-muted hover:text-ink"
                        )}
                      >
                        {style === "NORTH_INDIAN" ? "North Indian" : "South Indian"}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specific Questions */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <Label>Key Questions for Acharya (up to 5)</Label>
                  {(astrology.questions?.length ?? 0) < 5 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={submitting}
                      onClick={handleAddQuestion}
                    >
                      + Add Question
                    </Button>
                  ) : null}
                </div>
                <div className="space-y-2">
                  {(astrology.questions ?? [""]).map((q, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Input
                        type="text"
                        maxLength={300}
                        disabled={submitting}
                        placeholder={`Question ${idx + 1} (e.g. Career transition, marriage timing, remedies)`}
                        value={q}
                        onChange={(e) => handleUpdateQuestion(idx, e.target.value)}
                      />
                      {(astrology.questions?.length ?? 0) > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveQuestion(idx)}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="consult-notes">Additional Context / Notes (optional)</Label>
                <textarea
                  id="consult-notes"
                  rows={3}
                  maxLength={1000}
                  disabled={submitting}
                  placeholder="Share any background or life events relevant to your consultation..."
                  value={astrology.notes ?? ""}
                  onChange={(e) => setAstrology((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                />
              </div>
            </div>

            {/* Vastu Floorplan & Notes Section */}
            <div className="space-y-4 rounded-xl border border-sand-border bg-sand/30 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base font-bold text-ink">
                    Vastu Floorplan & Property Notes
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Upload your home, office, or plot layout for directional Vastu evaluation.
                  </p>
                </div>
                {!isVastu ? (
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={showVastuSection}
                      onChange={(e) => setShowVastuSection(e.target.checked)}
                      className="h-4 w-4 rounded accent-saffron cursor-pointer"
                    />
                    Include Vastu floorplan
                  </label>
                ) : null}
              </div>

              {showVastuSection ? (
                <div className="space-y-4">
                  <VastuFloorplanUploader
                    bookingId={booking.id}
                    initialKey={vastuFloorplanKey}
                    onUploaded={(key) => setVastuFloorplanKey(key)}
                    onCleared={() => setVastuFloorplanKey(null)}
                    disabled={submitting}
                  />

                  <div className="space-y-1.5">
                    <Label htmlFor="vastu-notes">Property Facing & Vastu Concerns</Label>
                    <textarea
                      id="vastu-notes"
                      rows={3}
                      maxLength={1000}
                      disabled={submitting}
                      placeholder="e.g. North-East entrance apartment, kitchen in South-East, seeking guidance on home office placement..."
                      value={vastuNotes}
                      onChange={(e) => setVastuNotes(e.target.value)}
                      className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {currentStep.id === "prasadam" ? (
          <div className="space-y-5">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-sand-border bg-sand/35 p-4">
              <input
                type="checkbox"
                checked={includePrasadam}
                onChange={(e) => setIncludePrasadam(e.target.checked)}
                disabled={submitting}
                className="mt-1 h-4 w-4 rounded accent-saffron cursor-pointer"
              />
              <div>
                <p className="text-sm font-semibold text-ink">
                  Ship blessed Temple Prasadam to my address
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Sacred vibhuti, kumkum, mauli, and dry prasadam energized during your Puja are
                  dispatched after completion. Uncheck if you prefer a purely virtual Sankalp.
                </p>
              </div>
            </label>

            {includePrasadam ? (
              <div className="grid gap-4 rounded-xl border border-sand-border bg-surface p-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-name">Recipient Full Name *</Label>
                  <Input
                    id="prasadam-name"
                    type="text"
                    maxLength={120}
                    disabled={submitting}
                    value={prasadamAddress.fullName}
                    onChange={(e) =>
                      setPrasadamAddress((p) => ({ ...p, fullName: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-phone">Phone Number *</Label>
                  <Input
                    id="prasadam-phone"
                    type="tel"
                    maxLength={24}
                    disabled={submitting}
                    placeholder="+91 98765 43210"
                    value={prasadamAddress.phone}
                    onChange={(e) => setPrasadamAddress((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="prasadam-line1">Address Line 1 *</Label>
                  <Input
                    id="prasadam-line1"
                    type="text"
                    maxLength={200}
                    disabled={submitting}
                    placeholder="House / Flat No., Building, Street"
                    value={prasadamAddress.line1}
                    onChange={(e) => setPrasadamAddress((p) => ({ ...p, line1: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="prasadam-line2">Address Line 2 (optional)</Label>
                  <Input
                    id="prasadam-line2"
                    type="text"
                    maxLength={200}
                    disabled={submitting}
                    placeholder="Area, Landmark"
                    value={prasadamAddress.line2 ?? ""}
                    onChange={(e) => setPrasadamAddress((p) => ({ ...p, line2: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-city">City *</Label>
                  <Input
                    id="prasadam-city"
                    type="text"
                    maxLength={100}
                    disabled={submitting}
                    value={prasadamAddress.city}
                    onChange={(e) => setPrasadamAddress((p) => ({ ...p, city: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-state">State / Region *</Label>
                  {prasadamAddress.countryCode === "IN" ? (
                    <select
                      id="prasadam-state"
                      disabled={submitting}
                      value={prasadamAddress.stateCode}
                      onChange={(e) =>
                        setPrasadamAddress((p) => ({ ...p, stateCode: e.target.value }))
                      }
                      className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="prasadam-state"
                      type="text"
                      maxLength={16}
                      disabled={submitting}
                      placeholder="State / Province"
                      value={prasadamAddress.stateCode}
                      onChange={(e) =>
                        setPrasadamAddress((p) => ({ ...p, stateCode: e.target.value }))
                      }
                    />
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-postal">PIN / Postal Code *</Label>
                  <Input
                    id="prasadam-postal"
                    type="text"
                    maxLength={20}
                    disabled={submitting}
                    value={prasadamAddress.postalCode}
                    onChange={(e) =>
                      setPrasadamAddress((p) => ({ ...p, postalCode: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-country">Country</Label>
                  <select
                    id="prasadam-country"
                    disabled={submitting}
                    value={prasadamAddress.countryCode}
                    onChange={(e) =>
                      setPrasadamAddress((p) => ({
                        ...p,
                        countryCode: e.target.value,
                        stateCode: e.target.value === "IN" ? "DL" : p.stateCode,
                      }))
                    }
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                  >
                    <option value="IN">India (IN)</option>
                    <option value="US">United States (US)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="AU">Australia (AU)</option>
                    <option value="AE">United Arab Emirates (AE)</option>
                    <option value="SG">Singapore (SG)</option>
                  </select>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {currentStep.id === "confirm" ? (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              Please review your sacred booking details before locking in your Muhurat slot.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Selected Muhurat Slot
                </p>
                <p className="mt-1 font-semibold text-ink">
                  {selectedSlot ? formatSlotSummary(selectedSlot) : "Not selected"}
                </p>
                {selectedSlot?.muhuratLabel ? (
                  <Badge variant="saffron" className="mt-2">
                    {selectedSlot.muhuratLabel}
                  </Badge>
                ) : null}
              </div>

              {isPuja ? (
                <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Sankalp Participant
                  </p>
                  <p className="mt-1 font-semibold text-ink">{sankalp.devoteeName}</p>
                  <p className="text-xs text-ink-muted">
                    Gotra:{" "}
                    <strong className="text-ink">
                      {sankalp.gotraNotKnown ? "Kashyap" : sankalp.gotra}
                    </strong>
                    {sankalp.relation
                      ? ` · ${sankalp.relation === "Self" ? "Myself (Self)" : sankalp.relation}`
                      : ""}
                  </p>
                  {sankalp.placeOfBirth ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Birthplace: {sankalp.placeOfBirth}
                    </p>
                  ) : null}
                  {!booking.requiresSinglePersonSankalp &&
                  (sankalp.familyMembers?.length ?? 0) > 0 ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Family members included: {sankalp.familyMembers?.length}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Consultation Details
                  </p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {[astrology.dob, astrology.tob].filter(Boolean).join(" at ") ||
                      "Birth details optional / Vastu focus"}
                  </p>
                  {astrology.pob ? (
                    <p className="text-xs text-ink-muted">
                      {astrology.pob} ({astrology.timezone})
                    </p>
                  ) : null}
                  {vastuFloorplanKey ? (
                    <Badge variant="trust" className="mt-2">
                      Vastu Floorplan Attached
                    </Badge>
                  ) : null}
                </div>
              )}

              {isPuja ? (
                <div className="rounded-xl border border-sand-border bg-sand/30 p-4 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Prasadam Delivery
                  </p>
                  {includePrasadam ? (
                    <p className="mt-1 text-sm text-ink">
                      <strong>{prasadamAddress.fullName}</strong> ({prasadamAddress.phone}) —{" "}
                      {prasadamAddress.line1}
                      {prasadamAddress.line2 ? `, ${prasadamAddress.line2}` : ""},{" "}
                      {prasadamAddress.city}, {prasadamAddress.stateCode}{" "}
                      {prasadamAddress.postalCode}, {prasadamAddress.countryCode}
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-ink-muted">
                      Virtual Sankalp only — no physical Prasadam shipment requested.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-border pt-5">
          <div>
            {stepIndex > 0 ? (
              <Button type="button" variant="outline" disabled={submitting} onClick={handleBack}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
            ) : null}
          </div>

          <div>
            {currentStep.id === "confirm" ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={submitting}
                onClick={() => void handleConfirmSubmit()}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirming Booking…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Sacred Booking
                  </>
                )}
              </Button>
            ) : (
              <Button type="button" variant="primary" disabled={submitting} onClick={handleNext}>
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
