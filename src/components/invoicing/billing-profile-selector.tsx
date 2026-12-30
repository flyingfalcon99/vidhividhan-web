"use client";

import * as React from "react";
import { AlertCircle, Building2, CheckCircle2, FileSpreadsheet, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { RegisteredAddressSnapshot } from "@/db/schema/invoicing";
import { INDIAN_STATES } from "@/modules/checkout/checkout.types";
import { INDIAN_GSTIN_REGEX, type BillingProfileDto } from "@/modules/invoicing/invoicing.types";

export interface B2BBillingSelection {
  enabled: boolean;
  billingProfileId?: string;
  buyerLegalName: string;
  buyerGstin: string;
  buyerRegisteredAddress: RegisteredAddressSnapshot;
  stateCode: string;
}

export interface BillingProfileSelectorProps {
  value: B2BBillingSelection;
  onChange: (next: B2BBillingSelection) => void;
  savedProfiles?: BillingProfileDto[];
  disabled?: boolean;
  className?: string;
}

const GSTIN_STATE_PREFIX_TO_CODE: Record<string, string> = {
  "03": "PB",
  "05": "UK",
  "06": "HR",
  "07": "DL",
  "08": "RJ",
  "09": "UP",
  "10": "BR",
  "18": "AS",
  "19": "WB",
  "21": "OR",
  "23": "MP",
  "24": "GJ",
  "27": "MH",
  "29": "KA",
  "32": "KL",
  "33": "TN",
  "36": "TG",
  "37": "AP",
};

export function createEmptyB2BBillingSelection(defaultStateCode = "DL"): B2BBillingSelection {
  return {
    enabled: false,
    billingProfileId: undefined,
    buyerLegalName: "",
    buyerGstin: "",
    buyerRegisteredAddress: {
      line1: "",
      line2: "",
      city: "",
      postalCode: "",
    },
    stateCode: defaultStateCode,
  };
}

export function isB2BBillingSelectionValid(selection: B2BBillingSelection): boolean {
  if (!selection.enabled) return true;
  if (selection.billingProfileId) return true;
  const gstin = selection.buyerGstin.trim().toUpperCase();
  return (
    selection.buyerLegalName.trim().length >= 2 &&
    INDIAN_GSTIN_REGEX.test(gstin) &&
    selection.buyerRegisteredAddress.line1.trim().length >= 3 &&
    selection.buyerRegisteredAddress.city.trim().length >= 2 &&
    selection.buyerRegisteredAddress.postalCode.trim().length >= 3 &&
    selection.stateCode.trim().length >= 2
  );
}

export function BillingProfileSelector({
  value,
  onChange,
  savedProfiles = [],
  disabled = false,
  className,
}: BillingProfileSelectorProps) {
  const hasSavedProfiles = savedProfiles.length > 0;
  const isManualMode = !hasSavedProfiles || !value.billingProfileId;

  const normalizedGstin = value.buyerGstin.trim().toUpperCase();
  const isGstinValid = INDIAN_GSTIN_REGEX.test(normalizedGstin);
  const showGstinError = normalizedGstin.length > 0 && !isGstinValid;

  function handleToggle(checked: boolean) {
    if (!checked) {
      onChange({
        ...value,
        enabled: false,
      });
      return;
    }

    if (hasSavedProfiles && !value.billingProfileId) {
      const defaultProfile = savedProfiles.find((p) => p.isDefault) ?? savedProfiles[0];
      if (defaultProfile) {
        onChange({
          enabled: true,
          billingProfileId: defaultProfile.id,
          buyerLegalName: defaultProfile.legalName,
          buyerGstin: defaultProfile.gstin ?? "",
          buyerRegisteredAddress: { ...defaultProfile.registeredAddress },
          stateCode: defaultProfile.stateCode,
        });
        return;
      }
    }

    onChange({
      ...value,
      enabled: true,
    });
  }

  function handleSelectSavedProfile(profile: BillingProfileDto) {
    onChange({
      enabled: true,
      billingProfileId: profile.id,
      buyerLegalName: profile.legalName,
      buyerGstin: profile.gstin ?? "",
      buyerRegisteredAddress: { ...profile.registeredAddress },
      stateCode: profile.stateCode,
    });
  }

  function handleSelectManualEntry() {
    onChange({
      ...value,
      enabled: true,
      billingProfileId: undefined,
    });
  }

  function handleGstinChange(raw: string) {
    const cleaned = raw
      .replace(/[^0-9a-zA-Z]/g, "")
      .toUpperCase()
      .slice(0, 15);
    const prefix = cleaned.slice(0, 2);
    const inferredState = GSTIN_STATE_PREFIX_TO_CODE[prefix];

    onChange({
      ...value,
      billingProfileId: undefined,
      buyerGstin: cleaned,
      stateCode:
        cleaned.length === 15 && INDIAN_GSTIN_REGEX.test(cleaned) && inferredState
          ? inferredState
          : value.stateCode,
    });
  }

  function updateAddressField<K extends keyof RegisteredAddressSnapshot>(key: K, val: string) {
    onChange({
      ...value,
      billingProfileId: undefined,
      buyerRegisteredAddress: {
        ...value.buyerRegisteredAddress,
        [key]: val,
      },
    });
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-sand-border bg-surface transition-colors",
        value.enabled && "border-saffron/40 shadow-xs",
        className
      )}
    >
      {/* Top Toggle Row */}
      <label className="flex cursor-pointer items-start justify-between gap-4 p-4 select-none">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            disabled={disabled}
            checked={value.enabled}
            onChange={(e) => handleToggle(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-sand-border accent-saffron cursor-pointer"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">Need a B2B GST Tax Invoice?</span>
              <Badge variant="neutral" className="text-[11px]">
                <FileSpreadsheet className="h-3 w-3 text-saffron" />
                GST ITC Compliant
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              Add your company GSTIN and registered business address to receive a compliant B2B Tax
              Invoice for Input Tax Credit.
            </p>
          </div>
        </div>
      </label>

      {value.enabled ? (
        <div className="space-y-5 border-t border-sand-border px-4 py-5">
          {/* Saved Billing Profiles Selector */}
          {hasSavedProfiles ? (
            <div className="space-y-2.5">
              <Label className="text-xs uppercase tracking-wider text-ink-muted">
                Saved GST Billing Profiles
              </Label>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {savedProfiles.map((profile) => {
                  const selected = value.billingProfileId === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectSavedProfile(profile)}
                      className={cn(
                        "flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer disabled:opacity-50",
                        selected
                          ? "border-saffron bg-saffron-soft/75 ring-1 ring-saffron/30"
                          : "border-sand-border bg-canvas/50 hover:border-saffron/50"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
                          <Building2 className="h-3.5 w-3.5 text-saffron" />
                          {profile.label}
                        </span>
                        {profile.isDefault ? (
                          <Badge variant="trust" className="px-1.5 py-0 text-[10px]">
                            Default
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs font-semibold text-ink">{profile.legalName}</p>
                      {profile.gstin ? (
                        <p className="font-mono text-[11px] font-semibold text-saffron">
                          GSTIN: {profile.gstin}
                        </p>
                      ) : null}
                      <p className="line-clamp-1 text-[11px] text-ink-muted">
                        {profile.registeredAddress.line1}, {profile.registeredAddress.city} (
                        {profile.stateCode})
                      </p>
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleSelectManualEntry}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed p-3.5 text-center transition-colors cursor-pointer disabled:opacity-50",
                    isManualMode
                      ? "border-saffron bg-saffron-soft/60 text-saffron"
                      : "border-sand-border bg-surface text-ink-muted hover:border-saffron/60 hover:text-saffron"
                  )}
                >
                  <PlusCircle className="h-4 w-4" />
                  <span className="text-xs font-semibold">Enter New GST Billing Details</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* Manual GST Entry Form */}
          {isManualMode ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="b2b-legal-name">
                    Registered Legal / Company Name <span className="text-saffron">*</span>
                  </Label>
                  <Input
                    id="b2b-legal-name"
                    type="text"
                    maxLength={160}
                    disabled={disabled}
                    placeholder="e.g. Vidhividhan Enterprises Pvt. Ltd."
                    value={value.buyerLegalName}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        billingProfileId: undefined,
                        buyerLegalName: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="b2b-gstin">
                      15-Digit GSTIN <span className="text-saffron">*</span>
                    </Label>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {normalizedGstin.length}/15
                    </span>
                  </div>
                  <Input
                    id="b2b-gstin"
                    type="text"
                    maxLength={15}
                    disabled={disabled}
                    placeholder="06AAECE1234F1Z5"
                    value={value.buyerGstin}
                    onChange={(e) => handleGstinChange(e.target.value)}
                    className={cn(
                      "font-mono uppercase tracking-wider",
                      isGstinValid && "border-teal-trust focus-visible:border-teal-trust",
                      showGstinError && "border-red-400 focus-visible:border-red-500"
                    )}
                  />
                  {isGstinValid ? (
                    <p className="flex items-center gap-1 text-xs font-medium text-teal-trust">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Valid 15-character Indian GSTIN
                    </p>
                  ) : showGstinError ? (
                    <p className="flex items-start gap-1 text-xs font-medium text-red-700">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      Enter a valid 15-char GSTIN (e.g. 06AAECE1234F1Z5)
                    </p>
                  ) : (
                    <p className="text-[11px] text-ink-muted">
                      Format: 2-digit state code + 10-char PAN + entity + Z + checksum
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="b2b-addr-line1">
                    Registered Address Line 1 <span className="text-saffron">*</span>
                  </Label>
                  <Input
                    id="b2b-addr-line1"
                    type="text"
                    maxLength={200}
                    disabled={disabled}
                    placeholder="Office / Building No., Street, Industrial Area"
                    value={value.buyerRegisteredAddress.line1}
                    onChange={(e) => updateAddressField("line1", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="b2b-addr-line2">
                    Registered Address Line 2{" "}
                    <span className="text-xs font-normal text-ink-muted">(optional)</span>
                  </Label>
                  <Input
                    id="b2b-addr-line2"
                    type="text"
                    maxLength={200}
                    disabled={disabled}
                    placeholder="Locality, Landmark"
                    value={value.buyerRegisteredAddress.line2 ?? ""}
                    onChange={(e) => updateAddressField("line2", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="b2b-city">
                    City <span className="text-saffron">*</span>
                  </Label>
                  <Input
                    id="b2b-city"
                    type="text"
                    maxLength={100}
                    disabled={disabled}
                    placeholder="e.g. Gurugram"
                    value={value.buyerRegisteredAddress.city}
                    onChange={(e) => updateAddressField("city", e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="b2b-state">
                      GST State <span className="text-saffron">*</span>
                    </Label>
                    <select
                      id="b2b-state"
                      disabled={disabled}
                      value={value.stateCode}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          billingProfileId: undefined,
                          stateCode: e.target.value,
                        })
                      }
                      className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="b2b-postal">
                      PIN Code <span className="text-saffron">*</span>
                    </Label>
                    <Input
                      id="b2b-postal"
                      type="text"
                      maxLength={20}
                      disabled={disabled}
                      placeholder="122001"
                      value={value.buyerRegisteredAddress.postalCode}
                      onChange={(e) => updateAddressField("postalCode", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
