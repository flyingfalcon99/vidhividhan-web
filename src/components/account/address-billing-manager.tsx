"use client";

import * as React from "react";
import {
  Building2,
  CheckCircle2,
  Edit3,
  Gift,
  MapPin,
  Package,
  Plus,
  ReceiptText,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  ADDRESS_PURPOSES,
  type AddressPurpose,
  type BillingProfileDto,
  type UserAddressDto,
} from "@/modules/account/account.types";
import { INDIAN_GSTIN_REGEX } from "@/modules/invoicing/invoicing.types";

const INDIAN_STATES = [
  { code: "AN", name: "Andaman & Nicobar Islands" },
  { code: "AP", name: "Andhra Pradesh" },
  { code: "AR", name: "Arunachal Pradesh" },
  { code: "AS", name: "Assam" },
  { code: "BR", name: "Bihar" },
  { code: "CH", name: "Chandigarh" },
  { code: "CG", name: "Chhattisgarh" },
  { code: "DL", name: "Delhi" },
  { code: "GA", name: "Goa" },
  { code: "GJ", name: "Gujarat" },
  { code: "HR", name: "Haryana" },
  { code: "HP", name: "Himachal Pradesh" },
  { code: "JK", name: "Jammu & Kashmir" },
  { code: "JH", name: "Jharkhand" },
  { code: "KA", name: "Karnataka" },
  { code: "KL", name: "Kerala" },
  { code: "LA", name: "Ladakh" },
  { code: "MP", name: "Madhya Pradesh" },
  { code: "MH", name: "Maharashtra" },
  { code: "MN", name: "Manipur" },
  { code: "ML", name: "Meghalaya" },
  { code: "MZ", name: "Mizoram" },
  { code: "NL", name: "Nagaland" },
  { code: "OR", name: "Odisha" },
  { code: "PY", name: "Puducherry" },
  { code: "PB", name: "Punjab" },
  { code: "RJ", name: "Rajasthan" },
  { code: "SK", name: "Sikkim" },
  { code: "TN", name: "Tamil Nadu" },
  { code: "TS", name: "Telangana" },
  { code: "TR", name: "Tripura" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "UK", name: "Uttarakhand" },
  { code: "WB", name: "West Bengal" },
];

const PURPOSE_META: Record<
  AddressPurpose,
  { label: string; description: string; badgeVariant: "saffron" | "trust" | "neutral" }
> = {
  BOTH: {
    label: "Shipping & Prasadam",
    description: "Use for both Pooja Samagri orders and Puja Prasadam delivery",
    badgeVariant: "saffron",
  },
  SHIPPING: {
    label: "Samagri Shipping",
    description: "Physical Pooja Samagri & store orders",
    badgeVariant: "neutral",
  },
  PRASADAM: {
    label: "Puja Prasadam",
    description: "Sacred temple Prasadam & Vibhuti dispatch",
    badgeVariant: "trust",
  },
};

export interface AddressBillingManagerProps {
  initialAddresses?: UserAddressDto[];
  initialBillingProfiles?: BillingProfileDto[];
  initialTab?: "addresses" | "billing";
}

interface AddressFormState {
  label: string;
  addressPurpose: AddressPurpose;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  stateCode: string;
  postalCode: string;
  countryCode: string;
  isDefaultShipping: boolean;
  isDefaultPrasadam: boolean;
}

interface BillingFormState {
  label: string;
  gstin: string;
  legalName: string;
  line1: string;
  line2: string;
  city: string;
  postalCode: string;
  stateCode: string;
  countryCode: string;
  isDefault: boolean;
}

const EMPTY_ADDRESS_FORM: AddressFormState = {
  label: "",
  addressPurpose: "BOTH",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  stateCode: "HR",
  postalCode: "",
  countryCode: "IN",
  isDefaultShipping: false,
  isDefaultPrasadam: false,
};

const EMPTY_BILLING_FORM: BillingFormState = {
  label: "",
  gstin: "",
  legalName: "",
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  stateCode: "HR",
  countryCode: "IN",
  isDefault: false,
};

export function AddressBillingManager({
  initialAddresses,
  initialBillingProfiles,
  initialTab = "addresses",
}: AddressBillingManagerProps) {
  const [activeTab, setActiveTab] = React.useState<"addresses" | "billing">(initialTab);
  const [addresses, setAddresses] = React.useState<UserAddressDto[]>(initialAddresses ?? []);
  const [billingProfiles, setBillingProfiles] = React.useState<BillingProfileDto[]>(
    initialBillingProfiles ?? []
  );
  const [loading, setLoading] = React.useState(
    initialAddresses === undefined || initialBillingProfiles === undefined
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showAddressForm, setShowAddressForm] = React.useState(false);
  const [editingAddressId, setEditingAddressId] = React.useState<string | null>(null);
  const [addressForm, setAddressForm] = React.useState<AddressFormState>(EMPTY_ADDRESS_FORM);

  const [showBillingForm, setShowBillingForm] = React.useState(false);
  const [editingBillingId, setEditingBillingId] = React.useState<string | null>(null);
  const [billingForm, setBillingForm] = React.useState<BillingFormState>(EMPTY_BILLING_FORM);

  React.useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      if (initialAddresses !== undefined && initialBillingProfiles !== undefined) return;
      setLoading(true);
      try {
        const [addrRes, billRes] = await Promise.all([
          initialAddresses === undefined ? fetch("/api/account/addresses") : null,
          initialBillingProfiles === undefined ? fetch("/api/account/billing-profiles") : null,
        ]);

        if (!cancelled && addrRes && addrRes.ok) {
          const data = (await addrRes.json()) as { addresses?: UserAddressDto[] };
          setAddresses(data.addresses ?? []);
        }
        if (!cancelled && billRes && billRes.ok) {
          const data = (await billRes.json()) as { billingProfiles?: BillingProfileDto[] };
          setBillingProfiles(data.billingProfiles ?? []);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: "error", message: "Could not load saved addresses & GST profiles." });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [initialAddresses, initialBillingProfiles]);

  async function refreshAddresses() {
    const res = await fetch("/api/account/addresses");
    if (res.ok) {
      const data = (await res.json()) as { addresses?: UserAddressDto[] };
      setAddresses(data.addresses ?? []);
    }
  }

  async function refreshBillingProfiles() {
    const res = await fetch("/api/account/billing-profiles");
    if (res.ok) {
      const data = (await res.json()) as { billingProfiles?: BillingProfileDto[] };
      setBillingProfiles(data.billingProfiles ?? []);
    }
  }

  function openNewAddressForm() {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      isDefaultShipping: addresses.length === 0,
      isDefaultPrasadam: addresses.length === 0,
    });
    setShowAddressForm(true);
    setFeedback(null);
  }

  function openEditAddressForm(addr: UserAddressDto) {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label,
      addressPurpose: addr.addressPurpose,
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 ?? "",
      city: addr.city,
      stateCode: addr.stateCode,
      postalCode: addr.postalCode,
      countryCode: addr.countryCode,
      isDefaultShipping: addr.isDefaultShipping,
      isDefaultPrasadam: addr.isDefaultPrasadam,
    });
    setShowAddressForm(true);
    setFeedback(null);
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const url = editingAddressId
        ? `/api/account/addresses/${editingAddressId}`
        : "/api/account/addresses";
      const method = editingAddressId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...addressForm,
          line2: addressForm.line2.trim() || null,
          stateCode: addressForm.stateCode.trim().toUpperCase(),
          countryCode: addressForm.countryCode.trim().toUpperCase(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Unable to save delivery address.");
      }

      await refreshAddresses();
      setShowAddressForm(false);
      setEditingAddressId(null);
      setFeedback({
        type: "success",
        message: editingAddressId
          ? "Delivery address updated successfully."
          : "Delivery address saved to your address book.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to save delivery address.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetAddressDefault(
    id: string,
    flag: "isDefaultShipping" | "isDefaultPrasadam"
  ) {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/account/addresses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [flag]: true }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Unable to update default address.");
      }
      await refreshAddresses();
      setFeedback({
        type: "success",
        message:
          flag === "isDefaultShipping"
            ? "Updated default Samagri shipping address."
            : "Updated default Puja Prasadam delivery address.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to update default address.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || "Unable to delete delivery address.");
      }
      setAddresses((prev) => prev.filter((item) => item.id !== id));
      setFeedback({ type: "success", message: "Delivery address removed." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to delete delivery address.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  function openNewBillingForm() {
    setEditingBillingId(null);
    setBillingForm({
      ...EMPTY_BILLING_FORM,
      isDefault: billingProfiles.length === 0,
    });
    setShowBillingForm(true);
    setFeedback(null);
  }

  function openEditBillingForm(profile: BillingProfileDto) {
    setEditingBillingId(profile.id);
    setBillingForm({
      label: profile.label,
      gstin: profile.gstin ?? "",
      legalName: profile.legalName,
      line1: profile.registeredAddress.line1,
      line2: profile.registeredAddress.line2 ?? "",
      city: profile.registeredAddress.city,
      postalCode: profile.registeredAddress.postalCode,
      stateCode: profile.stateCode,
      countryCode: profile.countryCode,
      isDefault: profile.isDefault,
    });
    setShowBillingForm(true);
    setFeedback(null);
  }

  async function handleSaveBillingProfile(e: React.FormEvent) {
    e.preventDefault();
    const normalizedGstin = billingForm.gstin.trim().toUpperCase();
    if (normalizedGstin && !INDIAN_GSTIN_REGEX.test(normalizedGstin)) {
      setFeedback({
        type: "error",
        message: "Enter a valid 15-character Indian GSTIN (e.g. 06AAECE1234F1Z5) or leave blank.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const url = editingBillingId
        ? `/api/account/billing-profiles/${editingBillingId}`
        : "/api/account/billing-profiles";
      const method = editingBillingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: billingForm.label,
          gstin: normalizedGstin,
          legalName: billingForm.legalName,
          registeredAddress: {
            line1: billingForm.line1,
            ...(billingForm.line2.trim() ? { line2: billingForm.line2.trim() } : {}),
            city: billingForm.city,
            postalCode: billingForm.postalCode,
          },
          stateCode: billingForm.stateCode.trim().toUpperCase(),
          countryCode: billingForm.countryCode.trim().toUpperCase(),
          isDefault: billingForm.isDefault,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Unable to save GST billing profile.");
      }

      await refreshBillingProfiles();
      setShowBillingForm(false);
      setEditingBillingId(null);
      setFeedback({
        type: "success",
        message: editingBillingId
          ? "GST billing profile updated."
          : "GST billing profile saved for invoice generation.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to save GST billing profile.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetDefaultBilling(id: string) {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/account/billing-profiles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Unable to update default billing profile.");
      }
      await refreshBillingProfiles();
      setFeedback({ type: "success", message: "Updated default GST billing profile." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to update default billing profile.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBilling(id: string) {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/account/billing-profiles/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || "Unable to delete billing profile.");
      }
      setBillingProfiles((prev) => prev.filter((item) => item.id !== id));
      setFeedback({ type: "success", message: "GST billing profile removed." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to delete billing profile.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Dual-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-border pb-3">
        <div
          role="tablist"
          aria-label="Address Book and GST Billing Tabs"
          className="inline-flex rounded-xl border border-sand-border bg-sand/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "addresses"}
            onClick={() => {
              setActiveTab("addresses");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "addresses"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <MapPin className="h-4 w-4 text-saffron" />
            Delivery Addresses ({addresses.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "billing"}
            onClick={() => {
              setActiveTab("billing");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "billing"
                ? "bg-surface text-ink shadow-xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <ReceiptText className="h-4 w-4 text-saffron" />
            B2B GST Billing ({billingProfiles.length})
          </button>
        </div>

        {activeTab === "addresses" ? (
          <Button size="sm" onClick={openNewAddressForm} disabled={submitting}>
            <Plus className="h-4 w-4" />
            Add Delivery Address
          </Button>
        ) : (
          <Button size="sm" onClick={openNewBillingForm} disabled={submitting}>
            <Plus className="h-4 w-4" />
            Add GST Billing Profile
          </Button>
        )}
      </div>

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
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {loading ? (
        <Card className="text-sm text-ink-muted">
          Loading your saved addresses and billing details…
        </Card>
      ) : activeTab === "addresses" ? (
        <div className="space-y-5">
          {showAddressForm ? (
            <Card className="border-saffron/35 bg-surface">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <CardTitle>
                    {editingAddressId ? "Edit Delivery Address" : "New Delivery Address"}
                  </CardTitle>
                  <CardDescription>
                    Keep Samagri shipping and Puja Prasadam delivery addresses separate or combined.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowAddressForm(false);
                    setEditingAddressId(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleSaveAddress} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-label">Address Label *</Label>
                    <Input
                      id="addr-label"
                      required
                      placeholder="Home, Parents' House, Temple Office"
                      value={addressForm.label}
                      onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-purpose">Delivery Purpose *</Label>
                    <select
                      id="addr-purpose"
                      value={addressForm.addressPurpose}
                      onChange={(e) => {
                        const purpose = e.target.value as AddressPurpose;
                        setAddressForm({
                          ...addressForm,
                          addressPurpose: purpose,
                          isDefaultShipping:
                            purpose === "PRASADAM" ? false : addressForm.isDefaultShipping,
                          isDefaultPrasadam:
                            purpose === "SHIPPING" ? false : addressForm.isDefaultPrasadam,
                        });
                      }}
                      className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                    >
                      {ADDRESS_PURPOSES.map((purpose) => (
                        <option key={purpose} value={purpose}>
                          {PURPOSE_META[purpose].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-fullname">Recipient Full Name *</Label>
                    <Input
                      id="addr-fullname"
                      required
                      placeholder="Aarav Sharma"
                      value={addressForm.fullName}
                      onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-phone">Mobile / Contact Number *</Label>
                    <Input
                      id="addr-phone"
                      required
                      placeholder="+91 98765 43210"
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="addr-line1">Address Line 1 *</Label>
                  <Input
                    id="addr-line1"
                    required
                    placeholder="House / Flat No., Building, Street"
                    value={addressForm.line1}
                    onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="addr-line2">Address Line 2 (Landmark / Locality)</Label>
                  <Input
                    id="addr-line2"
                    placeholder="Sector, Landmark, Area (optional)"
                    value={addressForm.line2}
                    onChange={(e) => setAddressForm({ ...addressForm, line2: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="addr-city">City *</Label>
                    <Input
                      id="addr-city"
                      required
                      placeholder="Gurugram"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-state">State / Region *</Label>
                    {addressForm.countryCode.toUpperCase() === "IN" ? (
                      <select
                        id="addr-state"
                        value={addressForm.stateCode}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, stateCode: e.target.value })
                        }
                        className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st.code} value={st.code}>
                            {st.name} ({st.code})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        id="addr-state"
                        required
                        placeholder="CA / NY / TX"
                        value={addressForm.stateCode}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, stateCode: e.target.value })
                        }
                      />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-postal">PIN / Postal Code *</Label>
                    <Input
                      id="addr-postal"
                      required
                      placeholder="122002"
                      value={addressForm.postalCode}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, postalCode: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="addr-country">Country Code (ISO 2-letter) *</Label>
                    <Input
                      id="addr-country"
                      required
                      maxLength={2}
                      placeholder="IN"
                      value={addressForm.countryCode}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          countryCode: e.target.value.toUpperCase(),
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-2 pt-2">
                    {addressForm.addressPurpose !== "PRASADAM" ? (
                      <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={addressForm.isDefaultShipping}
                          onChange={(e) =>
                            setAddressForm({
                              ...addressForm,
                              isDefaultShipping: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-saffron"
                        />
                        Set as default Samagri shipping address
                      </label>
                    ) : null}
                    {addressForm.addressPurpose !== "SHIPPING" ? (
                      <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={addressForm.isDefaultPrasadam}
                          onChange={(e) =>
                            setAddressForm({
                              ...addressForm,
                              isDefaultPrasadam: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-saffron"
                        />
                        Set as default Puja Prasadam delivery address
                      </label>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowAddressForm(false);
                      setEditingAddressId(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Saving…" : editingAddressId ? "Update Address" : "Save Address"}
                  </Button>
                </div>
              </form>
            </Card>
          ) : null}

          {addresses.length === 0 ? (
            <Card className="text-center py-10">
              <MapPin className="mx-auto mb-3 h-8 w-8 text-saffron/70" />
              <CardTitle className="mb-1">No Saved Delivery Addresses</CardTitle>
              <CardDescription className="mx-auto mb-4 max-w-md">
                Save separate addresses for Pooja Samagri shipments and sacred Puja Prasadam
                deliveries so checkout and ritual booking stay 1-click fast.
              </CardDescription>
              <Button size="sm" onClick={openNewAddressForm}>
                <Plus className="h-4 w-4" />
                Add Your First Address
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {addresses.map((addr) => {
                const purposeInfo = PURPOSE_META[addr.addressPurpose];
                return (
                  <Card key={addr.id} className="flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif text-base font-bold text-ink">
                            {addr.label}
                          </span>
                          <Badge variant={purposeInfo.badgeVariant}>{purposeInfo.label}</Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${addr.label}`}
                            onClick={() => openEditAddressForm(addr)}
                            disabled={submitting}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${addr.label}`}
                            onClick={() => handleDeleteAddress(addr.id)}
                            disabled={submitting}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-700" />
                          </Button>
                        </div>
                      </div>

                      <div className="text-sm text-ink">
                        <p className="font-medium">{addr.fullName}</p>
                        <p className="text-ink-muted">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}
                        </p>
                        <p className="text-ink-muted">
                          {addr.city}, {addr.stateCode} {addr.postalCode}, {addr.countryCode}
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">Phone: {addr.phone}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {addr.isDefaultShipping ? (
                          <Badge variant="trust">
                            <Package className="h-3 w-3" /> Default Shipping
                          </Badge>
                        ) : null}
                        {addr.isDefaultPrasadam ? (
                          <Badge variant="saffron">
                            <Gift className="h-3 w-3" /> Default Prasadam
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-sand-border pt-3">
                      {addr.addressPurpose !== "PRASADAM" && !addr.isDefaultShipping ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={submitting}
                          onClick={() => handleSetAddressDefault(addr.id, "isDefaultShipping")}
                        >
                          Set Default Shipping
                        </Button>
                      ) : null}
                      {addr.addressPurpose !== "SHIPPING" && !addr.isDefaultPrasadam ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={submitting}
                          onClick={() => handleSetAddressDefault(addr.id, "isDefaultPrasadam")}
                        >
                          Set Default Prasadam
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {showBillingForm ? (
            <Card className="border-saffron/35 bg-surface">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <CardTitle>
                    {editingBillingId ? "Edit GST Billing Profile" : "New B2B GST Billing Profile"}
                  </CardTitle>
                  <CardDescription>
                    Decoupled from delivery addresses so your company GSTIN and registered office
                    appear accurately on statutory INR Tax Invoices.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowBillingForm(false);
                    setEditingBillingId(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleSaveBillingProfile} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-label">Profile Label *</Label>
                    <Input
                      id="bill-label"
                      required
                      placeholder="Head Office GST, Trust Billing"
                      value={billingForm.label}
                      onChange={(e) => setBillingForm({ ...billingForm, label: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-gstin">
                      Indian GSTIN (15 characters, optional for B2C)
                    </Label>
                    <Input
                      id="bill-gstin"
                      placeholder="06AAECE1234F1Z5"
                      maxLength={15}
                      value={billingForm.gstin}
                      onChange={(e) =>
                        setBillingForm({ ...billingForm, gstin: e.target.value.toUpperCase() })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bill-legal-name">Registered Legal Name *</Label>
                  <Input
                    id="bill-legal-name"
                    required
                    placeholder="Acme Devotional Trust / Pvt. Ltd."
                    value={billingForm.legalName}
                    onChange={(e) => setBillingForm({ ...billingForm, legalName: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bill-line1">Registered Office Address Line 1 *</Label>
                  <Input
                    id="bill-line1"
                    required
                    placeholder="Plot 42, Corporate Park"
                    value={billingForm.line1}
                    onChange={(e) => setBillingForm({ ...billingForm, line1: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bill-line2">Registered Office Address Line 2</Label>
                  <Input
                    id="bill-line2"
                    placeholder="Floor, Wing, Sector (optional)"
                    value={billingForm.line2}
                    onChange={(e) => setBillingForm({ ...billingForm, line2: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="bill-city">City *</Label>
                    <Input
                      id="bill-city"
                      required
                      placeholder="Gurugram"
                      value={billingForm.city}
                      onChange={(e) => setBillingForm({ ...billingForm, city: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-state">State Code *</Label>
                    <select
                      id="bill-state"
                      value={billingForm.stateCode}
                      onChange={(e) =>
                        setBillingForm({ ...billingForm, stateCode: e.target.value })
                      }
                      className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bill-postal">PIN Code *</Label>
                    <Input
                      id="bill-postal"
                      required
                      placeholder="122002"
                      value={billingForm.postalCode}
                      onChange={(e) =>
                        setBillingForm({ ...billingForm, postalCode: e.target.value })
                      }
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={billingForm.isDefault}
                    onChange={(e) =>
                      setBillingForm({ ...billingForm, isDefault: e.target.checked })
                    }
                    className="h-4 w-4 accent-saffron"
                  />
                  Use as default GST billing profile at checkout
                </label>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowBillingForm(false);
                      setEditingBillingId(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting
                      ? "Saving…"
                      : editingBillingId
                        ? "Update GST Profile"
                        : "Save GST Profile"}
                  </Button>
                </div>
              </form>
            </Card>
          ) : null}

          {billingProfiles.length === 0 ? (
            <Card className="text-center py-10">
              <Building2 className="mx-auto mb-3 h-8 w-8 text-saffron/70" />
              <CardTitle className="mb-1">No B2B GST Billing Profiles Yet</CardTitle>
              <CardDescription className="mx-auto mb-4 max-w-md">
                Add your organization&apos;s GSTIN, registered legal name, and billing state to
                automatically claim Input Tax Credit on Vidhividhan INR GST invoices.
              </CardDescription>
              <Button size="sm" onClick={openNewBillingForm}>
                <Plus className="h-4 w-4" />
                Add GST Billing Profile
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {billingProfiles.map((profile) => (
                <Card key={profile.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-base font-bold text-ink">
                          {profile.label}
                        </span>
                        {profile.isDefault ? (
                          <Badge variant="trust">
                            <CheckCircle2 className="h-3 w-3" /> Default
                          </Badge>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${profile.label}`}
                          onClick={() => openEditBillingForm(profile)}
                          disabled={submitting}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${profile.label}`}
                          onClick={() => handleDeleteBilling(profile.id)}
                          disabled={submitting}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-700" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      <p className="font-semibold text-ink">{profile.legalName}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {profile.gstin ? (
                          <Badge variant="saffron">GSTIN: {profile.gstin}</Badge>
                        ) : (
                          <Badge variant="neutral">Unregistered / B2C</Badge>
                        )}
                        <Badge variant="neutral">State: {profile.stateCode}</Badge>
                      </div>
                      <p className="pt-1 text-ink-muted">
                        {profile.registeredAddress.line1}
                        {profile.registeredAddress.line2
                          ? `, ${profile.registeredAddress.line2}`
                          : ""}
                      </p>
                      <p className="text-ink-muted">
                        {profile.registeredAddress.city}, {profile.stateCode}{" "}
                        {profile.registeredAddress.postalCode}, {profile.countryCode}
                      </p>
                    </div>
                  </div>

                  {!profile.isDefault ? (
                    <div className="border-t border-sand-border pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={submitting}
                        onClick={() => handleSetDefaultBilling(profile.id)}
                      >
                        Set as Default Billing Profile
                      </Button>
                    </div>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
