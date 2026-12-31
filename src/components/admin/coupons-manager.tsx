"use client";

import * as React from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Loader2,
  Percent,
  Plus,
  Power,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { CouponDiscountType } from "@/db/schema/commerce";
import type { AdminCouponRow } from "@/modules/admin/coupon-admin.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface CouponsManagerProps {
  initialCoupons?: AdminCouponRow[];
}

type CouponStatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "EXPIRED";

interface CouponFormState {
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountInput: string;
  minSubtotalRupees: string;
  maxDiscountRupees: string;
  maxUses: string;
  startsAtLocal: string;
  expiresAtLocal: string;
  active: boolean;
}

const EMPTY_FORM: CouponFormState = {
  code: "",
  description: "",
  discountType: "PERCENTAGE",
  discountInput: "",
  minSubtotalRupees: "0",
  maxDiscountRupees: "",
  maxUses: "",
  startsAtLocal: "",
  expiresAtLocal: "",
  active: true,
};

function formatInrPaise(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

function isoToDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function datetimeLocalToIso(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function isCouponExpired(coupon: AdminCouponRow): boolean {
  if (!coupon.expiresAt) return false;
  return new Date(coupon.expiresAt).getTime() < Date.now();
}

function formatDateShort(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function CouponsManager({ initialCoupons }: CouponsManagerProps) {
  const [coupons, setCoupons] = React.useState<AdminCouponRow[]>(initialCoupons ?? []);
  const [loading, setLoading] = React.useState(initialCoupons === undefined);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<CouponStatusFilter>("ALL");

  const [showForm, setShowForm] = React.useState(false);
  const [editingCouponId, setEditingCouponId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<CouponFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = React.useState(false);

  const [busyCouponId, setBusyCouponId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (initialCoupons !== undefined) return;
    let cancelled = false;
    async function loadCoupons() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/coupons", { cache: "no-store" });
        const json = (await res.json().catch(() => null)) as {
          coupons?: AdminCouponRow[];
          error?: string;
        } | null;
        if (!res.ok) {
          throw new Error(json?.error ?? "Unable to load coupons.");
        }
        if (!cancelled && json?.coupons) {
          setCoupons(json.coupons);
        }
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            tone: "error",
            message: err instanceof Error ? err.message : "Failed to load coupons.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCoupons();
    return () => {
      cancelled = true;
    };
  }, [initialCoupons]);

  const activeCount = React.useMemo(
    () => coupons.filter((c) => c.active && !isCouponExpired(c)).length,
    [coupons]
  );
  const totalRedemptions = React.useMemo(
    () => coupons.reduce((sum, c) => sum + c.usedCount, 0),
    [coupons]
  );
  const expiredOrPausedCount = coupons.length - activeCount;

  const filteredCoupons = React.useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return coupons.filter((c) => {
      const expired = isCouponExpired(c);
      if (statusFilter === "ACTIVE" && (!c.active || expired)) return false;
      if (statusFilter === "INACTIVE" && (c.active || expired)) return false;
      if (statusFilter === "EXPIRED" && !expired) return false;

      if (!term) return true;
      return c.code.toLowerCase().includes(term) || c.description.toLowerCase().includes(term);
    });
  }, [coupons, searchQuery, statusFilter]);

  function openCreateForm() {
    setEditingCouponId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setFeedback(null);
  }

  function openEditForm(row: AdminCouponRow) {
    setEditingCouponId(row.id);
    setForm({
      code: row.code,
      description: row.description,
      discountType: row.discountType,
      discountInput:
        row.discountType === "PERCENTAGE"
          ? String(row.discountValue)
          : (row.discountValue / 100).toFixed(row.discountValue % 100 === 0 ? 0 : 2),
      minSubtotalRupees: (row.minSubtotalInrPaise / 100).toFixed(
        row.minSubtotalInrPaise % 100 === 0 ? 0 : 2
      ),
      maxDiscountRupees:
        row.maxDiscountInrPaise !== null
          ? (row.maxDiscountInrPaise / 100).toFixed(row.maxDiscountInrPaise % 100 === 0 ? 0 : 2)
          : "",
      maxUses: row.maxUses !== null ? String(row.maxUses) : "",
      startsAtLocal: isoToDatetimeLocal(row.startsAt),
      expiresAtLocal: isoToDatetimeLocal(row.expiresAt),
      active: row.active,
    });
    setShowForm(true);
    setFeedback(null);
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const parsedDiscountRaw = Number(form.discountInput);
    if (!Number.isFinite(parsedDiscountRaw) || parsedDiscountRaw <= 0) {
      setFeedback({ tone: "error", message: "Please enter a valid positive discount value." });
      return;
    }

    const discountValue =
      form.discountType === "PERCENTAGE"
        ? Math.round(parsedDiscountRaw)
        : Math.round(parsedDiscountRaw * 100);

    if (form.discountType === "PERCENTAGE" && (discountValue < 1 || discountValue > 100)) {
      setFeedback({
        tone: "error",
        message: "Percentage discount must be between 1% and 100%.",
      });
      return;
    }

    const minSubtotalParsed = Number(form.minSubtotalRupees || "0");
    if (!Number.isFinite(minSubtotalParsed) || minSubtotalParsed < 0) {
      setFeedback({ tone: "error", message: "Minimum subtotal must be ₹0 or greater." });
      return;
    }

    let maxDiscountInrPaise: number | null = null;
    if (form.maxDiscountRupees.trim() !== "") {
      const capParsed = Number(form.maxDiscountRupees);
      if (!Number.isFinite(capParsed) || capParsed <= 0) {
        setFeedback({
          tone: "error",
          message: "Max discount cap must be a positive INR amount or left blank.",
        });
        return;
      }
      maxDiscountInrPaise = Math.round(capParsed * 100);
    }

    let maxUses: number | null = null;
    if (form.maxUses.trim() !== "") {
      const usesParsed = Math.floor(Number(form.maxUses));
      if (!Number.isFinite(usesParsed) || usesParsed <= 0) {
        setFeedback({
          tone: "error",
          message: "Max uses must be a positive whole number or left blank.",
        });
        return;
      }
      maxUses = usesParsed;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue,
      minSubtotalInrPaise: Math.round(minSubtotalParsed * 100),
      maxDiscountInrPaise,
      maxUses,
      startsAt: datetimeLocalToIso(form.startsAtLocal),
      expiresAt: datetimeLocalToIso(form.expiresAtLocal),
      active: form.active,
    };

    setSubmitting(true);
    try {
      const endpoint = editingCouponId
        ? `/api/admin/coupons/${encodeURIComponent(editingCouponId)}`
        : "/api/admin/coupons";

      const res = await fetch(endpoint, {
        method: editingCouponId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json().catch(() => null)) as {
        coupon?: AdminCouponRow;
        error?: string;
      } | null;

      if (!res.ok || !json?.coupon) {
        throw new Error(json?.error ?? "Unable to save coupon.");
      }

      const saved = json.coupon;
      setCoupons((prev) => {
        if (editingCouponId) {
          return prev.map((row) => (row.id === saved.id ? saved : row));
        }
        return [saved, ...prev];
      });

      setShowForm(false);
      setEditingCouponId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        tone: "success",
        message: editingCouponId
          ? `Updated coupon ${saved.code}.`
          : `Created festival coupon ${saved.code}.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Failed to save coupon.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(row: AdminCouponRow) {
    setBusyCouponId(row.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.active }),
      });

      const json = (await res.json().catch(() => null)) as {
        coupon?: AdminCouponRow;
        error?: string;
      } | null;

      if (!res.ok || !json?.coupon) {
        throw new Error(json?.error ?? "Unable to update coupon state.");
      }

      setCoupons((prev) => prev.map((c) => (c.id === row.id ? json.coupon! : c)));
      setFeedback({
        tone: "success",
        message: row.active
          ? `Paused coupon ${row.code}.`
          : `Activated coupon ${row.code} for checkout.`,
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Toggle failed.",
      });
    } finally {
      setBusyCouponId(null);
    }
  }

  async function handleDelete(row: AdminCouponRow) {
    setBusyCouponId(row.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        mode?: "deleted" | "deactivated";
        error?: string;
      } | null;

      if (!res.ok || !json?.ok) {
        throw new Error(json?.error ?? "Unable to remove coupon.");
      }

      if (json.mode === "deactivated") {
        setCoupons((prev) => prev.map((c) => (c.id === row.id ? { ...c, active: false } : c)));
        setFeedback({
          tone: "success",
          message: `${row.code} has ${row.usedCount} historical redemptions, so it was safely deactivated.`,
        });
      } else {
        setCoupons((prev) => prev.filter((c) => c.id !== row.id));
        setFeedback({
          tone: "success",
          message: `Deleted unused coupon ${row.code}.`,
        });
      }
      setConfirmDeleteId(null);
    } catch (err) {
      setFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setBusyCouponId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Active Coupons
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-teal-trust">{activeCount}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Redeemable in cart & checkout</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Total Redemptions
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-ink">{totalRedemptions}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Across all festival & promo codes</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Paused / Expired
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-saffron">{expiredOrPausedCount}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Inactive or past expiry date</p>
        </Card>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            feedback.tone === "success"
              ? "border-teal-trust/30 bg-teal-soft/75 text-teal-trust"
              : "border-red-200 bg-red-50/90 text-red-900"
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline underline-offset-2 opacity-80 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Create / Edit Coupon Form Panel */}
      {showForm ? (
        <Card className="border-saffron/35 bg-surface p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-sand-border pb-3">
            <div>
              <Badge variant="saffron">
                {editingCouponId ? "Edit Promotion" : "New Festival Coupon"}
              </Badge>
              <h3 className="mt-1 font-serif text-lg font-bold text-ink">
                {editingCouponId ? `Update Coupon ${form.code}` : "Create Promotional Coupon Code"}
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowForm(false);
                setEditingCouponId(null);
              }}
              aria-label="Close coupon form"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="coupon-code">Coupon Code *</Label>
                <Input
                  id="coupon-code"
                  required
                  minLength={3}
                  maxLength={40}
                  placeholder="SHIVRATRI15"
                  value={form.code}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                    }))
                  }
                  className="font-mono uppercase"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="coupon-desc">Description *</Label>
                <Input
                  id="coupon-desc"
                  required
                  minLength={3}
                  maxLength={200}
                  placeholder="15% off Mahashivratri Rudrabhishek & Homam bookings"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-type">Discount Type *</Label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-sand-border bg-canvas p-1">
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, discountType: "PERCENTAGE" }))}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      form.discountType === "PERCENTAGE"
                        ? "bg-saffron text-white shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    <Percent className="h-3.5 w-3.5" />
                    Percentage
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, discountType: "FLAT_MINOR" }))}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      form.discountType === "FLAT_MINOR"
                        ? "bg-saffron text-white shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    <Tag className="h-3.5 w-3.5" />
                    Flat INR ₹
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-val">
                  {form.discountType === "PERCENTAGE"
                    ? "Discount Percentage (1–100%) *"
                    : "Flat Discount Amount (INR ₹) *"}
                </Label>
                <Input
                  id="coupon-val"
                  type="number"
                  required
                  min="1"
                  max={form.discountType === "PERCENTAGE" ? "100" : undefined}
                  step={form.discountType === "PERCENTAGE" ? "1" : "0.01"}
                  placeholder={form.discountType === "PERCENTAGE" ? "15" : "250"}
                  value={form.discountInput}
                  onChange={(e) => setForm((prev) => ({ ...prev, discountInput: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-min">Min Cart Subtotal (INR ₹)</Label>
                <Input
                  id="coupon-min"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={form.minSubtotalRupees}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, minSubtotalRupees: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-cap">Max Discount Cap (INR ₹)</Label>
                <Input
                  id="coupon-cap"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Optional cap (e.g., 500)"
                  value={form.maxDiscountRupees}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, maxDiscountRupees: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-max-uses">Max Redemptions</Label>
                <Input
                  id="coupon-max-uses"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Blank = unlimited"
                  value={form.maxUses}
                  onChange={(e) => setForm((prev) => ({ ...prev, maxUses: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-starts">Starts At (Optional)</Label>
                <Input
                  id="coupon-starts"
                  type="datetime-local"
                  value={form.startsAtLocal}
                  onChange={(e) => setForm((prev) => ({ ...prev, startsAtLocal: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="coupon-expires">Expires At (Optional)</Label>
                <Input
                  id="coupon-expires"
                  type="datetime-local"
                  value={form.expiresAtLocal}
                  onChange={(e) => setForm((prev) => ({ ...prev, expiresAtLocal: e.target.value }))}
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                    className="h-4 w-4 rounded border-sand-border accent-saffron"
                  />
                  Active immediately
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-sand-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingCouponId(null);
                }}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : editingCouponId ? (
                  "Update Coupon"
                ) : (
                  "Create Coupon"
                )}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Toolbar */}
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            placeholder="Search coupon code or description…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter coupons by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CouponStatusFilter)}
            className="h-10 rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
          >
            <option value="ALL">All Coupons</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Paused</option>
            <option value="EXPIRED">Expired</option>
          </select>

          <Button type="button" onClick={openCreateForm}>
            <Plus className="h-4 w-4" />
            New Coupon
          </Button>
        </div>
      </Card>

      {/* Coupons Table */}
      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-saffron" />
            Loading promotional coupons…
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-serif text-lg font-bold text-ink">No coupons found</p>
            <p className="mt-1 text-sm text-ink-muted">
              Create your first festival or Sankalp discount code to reward devotees.
            </p>
            <Button type="button" className="mt-4" onClick={openCreateForm}>
              <Plus className="h-4 w-4" />
              Create Coupon
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand-border bg-sand/55 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3.5">Code & Offer</th>
                  <th className="px-4 py-3.5">Discount Rule</th>
                  <th className="px-4 py-3.5">Min Subtotal</th>
                  <th className="px-4 py-3.5">Usage</th>
                  <th className="px-4 py-3.5">Validity</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/80 bg-surface">
                {filteredCoupons.map((row) => {
                  const expired = isCouponExpired(row);
                  const isBusy = busyCouponId === row.id;
                  const isConfirming = confirmDeleteId === row.id;

                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "transition-colors hover:bg-canvas/70",
                        (!row.active || expired) && "bg-sand/20"
                      )}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md border border-saffron/30 bg-saffron-soft px-2 py-0.5 font-mono text-xs font-bold tracking-wide text-saffron">
                            {row.code}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-muted">{row.description}</p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink">
                          {row.discountType === "PERCENTAGE"
                            ? `${row.discountValue}% OFF`
                            : `${formatInrPaise(row.discountValue)} OFF`}
                        </p>
                        {row.maxDiscountInrPaise !== null ? (
                          <p className="mt-0.5 text-xs text-ink-muted">
                            Up to {formatInrPaise(row.maxDiscountInrPaise)}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="text-sm text-ink">
                          {row.minSubtotalInrPaise > 0
                            ? formatInrPaise(row.minSubtotalInrPaise)
                            : "No minimum"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">
                          {row.usedCount}
                          <span className="text-ink-muted">
                            {" / "}
                            {row.maxUses ?? "∞"}
                          </span>
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-ink-muted/70" />
                          <span>
                            {row.startsAt || row.expiresAt
                              ? `${formatDateShort(row.startsAt)} → ${formatDateShort(row.expiresAt)}`
                              : "Always valid"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {expired ? (
                          <Badge variant="neutral">Expired</Badge>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleActive(row)}
                            title="Click to toggle active status"
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-50 cursor-pointer",
                              row.active
                                ? "border-teal-trust/25 bg-teal-soft text-teal-trust"
                                : "border-sand-border bg-sand text-ink-muted"
                            )}
                          >
                            <Power className="h-3 w-3" />
                            {row.active ? "Active" : "Paused"}
                          </button>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              disabled={isBusy}
                              onClick={() => void handleDelete(row)}
                              className="h-8 bg-red-700 px-2.5 text-xs hover:bg-red-800"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Confirm"
                              )}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-8 px-2 text-xs"
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => openEditForm(row)}
                              className="h-8 px-2.5 text-xs"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(row.id)}
                              aria-label={`Delete or deactivate ${row.code}`}
                              className="h-8 px-2 text-ink-muted hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
