"use client";

import * as React from "react";
import { Plus, ShieldCheck, Sparkles, Trash2, UserCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SankalpDataPayload, SankalpFamilyMemberEntry } from "@/db/schema/booking";
import {
  MAHALAKSHMI_RELATION_OPTIONS,
  type MahalakshmiRelation,
} from "@/modules/booking/booking.types";

export interface SavedSankalpProfileOption {
  id: string;
  label: string;
  devoteeName: string;
  gotra: string;
  nakshatra?: string | null;
  rashi?: string | null;
  familyMembers?: SankalpFamilyMemberEntry[];
  isDefault?: boolean;
}

export interface SankalpFormProps {
  value: SankalpDataPayload;
  onChange: (next: SankalpDataPayload) => void;
  singlePersonMode?: boolean;
  savedProfiles?: SavedSankalpProfileOption[];
  disabled?: boolean;
  errors?: Partial<Record<keyof SankalpDataPayload, string>>;
  className?: string;
}

const PREFERRED_LANGUAGE_OPTIONS = [
  "Sanskrit (Vedic Chanting)",
  "Hindi",
  "English",
  "Tamil",
  "Telugu",
  "Marathi",
  "Gujarati",
  "Kannada",
  "Bengali",
] as const;

const FAMILY_RELATION_OPTIONS = [
  "Spouse",
  "Father",
  "Mother",
  "Son",
  "Daughter",
  "Brother",
  "Sister",
  "Parent",
  "Relative",
] as const;

const MAX_FAMILY_MEMBERS = 12;

export function createInitialSankalpData(
  overrides?: Partial<SankalpDataPayload>
): SankalpDataPayload {
  return {
    devoteeName: "",
    gotra: "",
    gotraNotKnown: false,
    relation: "Self",
    placeOfBirth: "",
    currentLocation: "",
    sameLocation: false,
    nakshatra: "",
    rashi: "",
    sankalpIntention: "",
    preferredLanguage: "Hindi",
    familyMembers: [],
    ...overrides,
  };
}

function formatRelationLabel(option: MahalakshmiRelation): string {
  return option === "Self" ? "Myself (Self)" : option;
}

export function SankalpForm({
  value,
  onChange,
  singlePersonMode = false,
  savedProfiles,
  disabled = false,
  errors,
  className,
}: SankalpFormProps) {
  const priorGotraRef = React.useRef<string>(
    value.gotra && value.gotra !== "Kashyap" ? value.gotra : ""
  );
  const priorLocationRef = React.useRef<string>(
    value.currentLocation && !value.sameLocation ? value.currentLocation : ""
  );
  const [activeProfileId, setActiveProfileId] = React.useState<string | null>(null);

  const gotraNotKnown = Boolean(value.gotraNotKnown);
  const sameLocation = Boolean(value.sameLocation);
  const familyMembers = value.familyMembers ?? [];

  function updateField<K extends keyof SankalpDataPayload>(
    key: K,
    fieldValue: SankalpDataPayload[K]
  ) {
    onChange({
      ...value,
      [key]: fieldValue,
    });
  }

  function handleGotraChange(nextGotra: string) {
    if (gotraNotKnown) return;
    priorGotraRef.current = nextGotra;
    updateField("gotra", nextGotra);
  }

  function handleGotraNotKnownToggle(checked: boolean) {
    if (checked) {
      if (value.gotra && value.gotra !== "Kashyap") {
        priorGotraRef.current = value.gotra;
      }
      onChange({
        ...value,
        gotraNotKnown: true,
        gotra: "Kashyap",
      });
    } else {
      onChange({
        ...value,
        gotraNotKnown: false,
        gotra: priorGotraRef.current,
      });
    }
  }

  function handlePlaceOfBirthChange(nextPob: string) {
    if (sameLocation) {
      onChange({
        ...value,
        placeOfBirth: nextPob,
        currentLocation: nextPob,
      });
    } else {
      updateField("placeOfBirth", nextPob);
    }
  }

  function handleCurrentLocationChange(nextLoc: string) {
    if (sameLocation) return;
    priorLocationRef.current = nextLoc;
    updateField("currentLocation", nextLoc);
  }

  function handleSameLocationToggle(checked: boolean) {
    if (checked) {
      if (value.currentLocation) {
        priorLocationRef.current = value.currentLocation;
      }
      onChange({
        ...value,
        sameLocation: true,
        currentLocation: value.placeOfBirth ?? "",
      });
    } else {
      onChange({
        ...value,
        sameLocation: false,
        currentLocation: priorLocationRef.current,
      });
    }
  }

  function handleApplyProfile(profile: SavedSankalpProfileOption) {
    const isKashyapDefault = profile.gotra.trim().toLowerCase() === "kashyap";
    if (!isKashyapDefault) {
      priorGotraRef.current = profile.gotra;
    }
    setActiveProfileId(profile.id);
    onChange({
      ...value,
      devoteeName: profile.devoteeName,
      gotra: profile.gotra,
      gotraNotKnown: false,
      nakshatra: profile.nakshatra ?? value.nakshatra ?? "",
      rashi: profile.rashi ?? value.rashi ?? "",
      familyMembers: singlePersonMode ? [] : (profile.familyMembers ?? []),
    });
  }

  function handleAddFamilyMember() {
    if (familyMembers.length >= MAX_FAMILY_MEMBERS) return;
    updateField("familyMembers", [
      ...familyMembers,
      { name: "", relation: "Spouse", gotra: value.gotra || "", nakshatra: "" },
    ]);
  }

  function handleUpdateFamilyMember(index: number, patch: Partial<SankalpFamilyMemberEntry>) {
    const updated = familyMembers.map((member, idx) =>
      idx === index ? { ...member, ...patch } : member
    );
    updateField("familyMembers", updated);
  }

  function handleRemoveFamilyMember(index: number) {
    updateField(
      "familyMembers",
      familyMembers.filter((_, idx) => idx !== index)
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {singlePersonMode ? (
        <div className="flex items-start gap-3 rounded-xl border border-saffron/25 bg-saffron-soft/70 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-saffron" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-ink">Dedicated Single-Person Sankalp Ritual</p>
            <p className="text-ink-muted">
              As per sacred Vedic protocol for this offering, the Sankalp is invoked exclusively for
              one named participant. Additional family members are not combined in a single booking.
            </p>
          </div>
        </div>
      ) : null}

      {savedProfiles && savedProfiles.length > 0 ? (
        <div className="rounded-xl border border-sand-border bg-sand/40 p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              <UserCheck className="h-4 w-4 text-saffron" />
              <span>Quick-fill from Saved Sankalp Profiles</span>
            </div>
            <Badge variant="neutral">{savedProfiles.length} saved</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedProfiles.map((profile) => {
              const isSelected = activeProfileId === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleApplyProfile(profile)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer disabled:opacity-50",
                    isSelected
                      ? "border-saffron bg-saffron-soft text-saffron"
                      : "border-sand-border bg-surface text-ink hover:border-saffron/60 hover:text-saffron"
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-semibold">{profile.label}</span>
                  <span className="text-ink-muted">
                    ({profile.devoteeName} · {profile.gotra})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Core Participant Identity */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sankalp-devotee-name">
            Participant&apos;s Full Name <span className="text-saffron">*</span>
          </Label>
          <Input
            id="sankalp-devotee-name"
            type="text"
            required
            maxLength={120}
            disabled={disabled}
            placeholder="e.g. Rajesh Kumar Sharma"
            value={value.devoteeName}
            onChange={(e) => updateField("devoteeName", e.target.value)}
          />
          {errors?.devoteeName ? (
            <p className="text-xs font-medium text-red-700">{errors.devoteeName}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sankalp-relation">Booking for</Label>
          <select
            id="sankalp-relation"
            disabled={disabled}
            value={value.relation ?? "Self"}
            onChange={(e) => updateField("relation", e.target.value as MahalakshmiRelation)}
            className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron disabled:cursor-not-allowed disabled:opacity-50"
          >
            {MAHALAKSHMI_RELATION_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {formatRelationLabel(option)}
              </option>
            ))}
          </select>
          {errors?.relation ? (
            <p className="text-xs font-medium text-red-700">{errors.relation}</p>
          ) : null}
        </div>
      </div>

      {/* Gotra with Kashyap fallback toggle */}
      <div className="space-y-2.5 rounded-xl border border-sand-border bg-surface p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="sankalp-gotra">
              Gotra <span className="text-saffron">*</span>
            </Label>
            {gotraNotKnown ? <Badge variant="saffron">Using Kashyap Gotra</Badge> : null}
          </div>
          <Input
            id="sankalp-gotra"
            type="text"
            maxLength={120}
            disabled={disabled}
            readOnly={gotraNotKnown}
            placeholder="e.g. Bharadwaj, Vashishta, Atri"
            value={value.gotra}
            onChange={(e) => handleGotraChange(e.target.value)}
            className={cn(
              gotraNotKnown && "bg-sand/50 text-ink-muted cursor-default focus-visible:ring-0"
            )}
          />
          {errors?.gotra ? (
            <p className="text-xs font-medium text-red-700">{errors.gotra}</p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-muted select-none">
          <input
            type="checkbox"
            disabled={disabled}
            checked={gotraNotKnown}
            onChange={(e) => handleGotraNotKnownToggle(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-sand-border accent-saffron cursor-pointer"
          />
          <span>
            I don&apos;t know my Gotra. Please use <strong>Kashyap Gotra</strong> for my Sankalp.
          </span>
        </label>
      </div>

      {/* Place of Birth & Current Location with live sync */}
      <div className="space-y-3 rounded-xl border border-sand-border bg-surface p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sankalp-pob">Place of Birth</Label>
            <Input
              id="sankalp-pob"
              type="text"
              maxLength={150}
              disabled={disabled}
              placeholder="City, State, Country"
              value={value.placeOfBirth ?? ""}
              onChange={(e) => handlePlaceOfBirthChange(e.target.value)}
            />
            {errors?.placeOfBirth ? (
              <p className="text-xs font-medium text-red-700">{errors.placeOfBirth}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sankalp-current-location">Current Location</Label>
            <Input
              id="sankalp-current-location"
              type="text"
              maxLength={150}
              disabled={disabled}
              readOnly={sameLocation}
              placeholder="City, State, Country"
              value={value.currentLocation ?? ""}
              onChange={(e) => handleCurrentLocationChange(e.target.value)}
              className={cn(
                sameLocation && "bg-sand/50 text-ink-muted cursor-default focus-visible:ring-0"
              )}
            />
            {errors?.currentLocation ? (
              <p className="text-xs font-medium text-red-700">{errors.currentLocation}</p>
            ) : null}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-muted select-none">
          <input
            type="checkbox"
            disabled={disabled}
            checked={sameLocation}
            onChange={(e) => handleSameLocationToggle(e.target.checked)}
            className="h-4 w-4 rounded border-sand-border accent-saffron cursor-pointer"
          />
          <span>Current location is the same as place of birth.</span>
        </label>
      </div>

      {/* Optional Vedic & Preference Fields */}
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="sankalp-nakshatra">
              Nakshatra <span className="text-xs font-normal text-ink-muted">(optional)</span>
            </Label>
            <Input
              id="sankalp-nakshatra"
              type="text"
              maxLength={80}
              disabled={disabled}
              placeholder="e.g. Rohini, Ashwini"
              value={value.nakshatra ?? ""}
              onChange={(e) => updateField("nakshatra", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sankalp-rashi">
              Rashi <span className="text-xs font-normal text-ink-muted">(optional)</span>
            </Label>
            <Input
              id="sankalp-rashi"
              type="text"
              maxLength={80}
              disabled={disabled}
              placeholder="e.g. Vrishabha, Simha"
              value={value.rashi ?? ""}
              onChange={(e) => updateField("rashi", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sankalp-language">Preferred Language</Label>
            <select
              id="sankalp-language"
              disabled={disabled}
              value={value.preferredLanguage ?? "Hindi"}
              onChange={(e) => updateField("preferredLanguage", e.target.value)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron disabled:cursor-not-allowed disabled:opacity-50"
            >
              {PREFERRED_LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="sankalp-intention">
              Sankalp Intention / Prayer Wish{" "}
              <span className="text-xs font-normal text-ink-muted">(optional)</span>
            </Label>
            <span className="text-xs text-ink-muted">
              {(value.sankalpIntention ?? "").length}/500
            </span>
          </div>
          <textarea
            id="sankalp-intention"
            rows={3}
            maxLength={500}
            disabled={disabled}
            placeholder="Share your specific sankalp wish (e.g. family well-being, health, prosperity, peace, new venture)..."
            value={value.sankalpIntention ?? ""}
            onChange={(e) => updateField("sankalpIntention", e.target.value)}
            className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>

      {/* Dynamic Family Members (hidden in protected single-person Mahalakshmi mode) */}
      {!singlePersonMode ? (
        <div className="space-y-3 rounded-xl border border-sand-border bg-sand/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-saffron" />
                <h4 className="font-serif text-base font-bold text-ink">
                  Family Members in Sankalp{" "}
                  <span className="font-sans text-xs font-normal text-ink-muted">(optional)</span>
                </h4>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Include up to {MAX_FAMILY_MEMBERS} family members to be blessed during the Vedic
                Sankalp chanting.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || familyMembers.length >= MAX_FAMILY_MEMBERS}
              onClick={handleAddFamilyMember}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Member
            </Button>
          </div>

          {familyMembers.length === 0 ? (
            <p className="rounded-lg border border-dashed border-sand-border bg-surface/70 px-4 py-3 text-xs text-ink-muted">
              No additional family members added yet. Click &ldquo;Add Member&rdquo; if you would
              like Panditji to include family names in the Sankalp.
            </p>
          ) : (
            <div className="space-y-3">
              {familyMembers.map((member, index) => (
                <div key={index} className="rounded-lg border border-sand-border bg-surface p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Family Member #{index + 1}
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveFamilyMember(index)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer disabled:opacity-50"
                      aria-label={`Remove family member ${index + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <Label htmlFor={`family-name-${index}`} className="text-xs">
                        Full Name *
                      </Label>
                      <Input
                        id={`family-name-${index}`}
                        type="text"
                        required
                        maxLength={120}
                        disabled={disabled}
                        placeholder="Member name"
                        value={member.name}
                        onChange={(e) => handleUpdateFamilyMember(index, { name: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`family-relation-${index}`} className="text-xs">
                        Relation *
                      </Label>
                      <select
                        id={`family-relation-${index}`}
                        disabled={disabled}
                        value={member.relation}
                        onChange={(e) =>
                          handleUpdateFamilyMember(index, { relation: e.target.value })
                        }
                        className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron disabled:opacity-50"
                      >
                        {FAMILY_RELATION_OPTIONS.map((rel) => (
                          <option key={rel} value={rel}>
                            {rel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`family-gotra-${index}`} className="text-xs">
                        Gotra (optional)
                      </Label>
                      <Input
                        id={`family-gotra-${index}`}
                        type="text"
                        maxLength={120}
                        disabled={disabled}
                        placeholder="Same as primary"
                        value={member.gotra ?? ""}
                        onChange={(e) => handleUpdateFamilyMember(index, { gotra: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`family-nakshatra-${index}`} className="text-xs">
                        Nakshatra (optional)
                      </Label>
                      <Input
                        id={`family-nakshatra-${index}`}
                        type="text"
                        maxLength={80}
                        disabled={disabled}
                        placeholder="e.g. Pushya"
                        value={member.nakshatra ?? ""}
                        onChange={(e) =>
                          handleUpdateFamilyMember(index, { nakshatra: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
