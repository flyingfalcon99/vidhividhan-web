"use client";

import * as React from "react";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn, type SupportedCurrency } from "@/lib/utils";
import type { OrderStatus } from "@/db/schema/commerce";
import type { FulfillmentKind, FulfillmentStatus } from "@/db/schema/operations";
import type {
  AdminOrderDto,
  AdminOrderFulfillmentDto,
  UpsertFulfillmentResult,
} from "@/modules/admin/order-admin.service";

const ORDER_STATUS_FILTERS: Array<{ value: "ALL" | OrderStatus; label: string }> = [
  { value: "ALL", label: "All Orders" },
  { value: "PAID", label: "Paid" },
  { value: "PROCESSING", label: "Processing" },
  { value: "FULFILLED", label: "Fulfilled" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
];

const FULFILLMENT_STATUS_OPTIONS: Array<{ value: FulfillmentStatus; label: string }> = [
  { value: "PACKING", label: "Packing" },
  { value: "DISPATCHED", label: "Dispatched" },
  { value: "IN_TRANSIT", label: "In Transit" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "RTO", label: "Returned to Origin (RTO)" },
];

const FULFILLMENT_KIND_OPTIONS: Array<{ value: FulfillmentKind; label: string }> = [
  { value: "SAMAGRI_SHIPMENT", label: "Samagri Shipment" },
  { value: "PRASADAM_DISPATCH", label: "Puja Prasadam Dispatch" },
];

function formatMoney(minorUnits: number, currency: SupportedCurrency): string {
  const major = minorUnits / 100;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
}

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

function getOrderStatusBadgeVariant(status: OrderStatus): "trust" | "saffron" | "neutral" | "dark" {
  switch (status) {
    case "FULFILLED":
      return "trust";
    case "PAID":
    case "PROCESSING":
      return "saffron";
    case "PENDING_PAYMENT":
      return "neutral";
    default:
      return "dark";
  }
}

function getFulfillmentBadgeVariant(
  status: FulfillmentStatus
): "trust" | "saffron" | "neutral" | "dark" {
  switch (status) {
    case "DELIVERED":
      return "trust";
    case "DISPATCHED":
    case "IN_TRANSIT":
      return "saffron";
    case "PACKING":
      return "neutral";
    default:
      return "dark";
  }
}

interface FulfillmentDraft {
  fulfillmentKind: FulfillmentKind;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  status: FulfillmentStatus;
  notes: string;
  notifyCustomer: boolean;
}

function buildDraftFromOrder(order: AdminOrderDto, kind?: FulfillmentKind): FulfillmentDraft {
  const resolvedKind: FulfillmentKind =
    kind ??
    (order.requiresShipping
      ? "SAMAGRI_SHIPMENT"
      : order.prasadamAddress
        ? "PRASADAM_DISPATCH"
        : "SAMAGRI_SHIPMENT");

  const existing: AdminOrderFulfillmentDto | null = order.latestFulfillments[resolvedKind] ?? null;

  return {
    fulfillmentKind: resolvedKind,
    carrier: existing?.carrier ?? "",
    trackingNumber: existing?.trackingNumber ?? "",
    trackingUrl: existing?.trackingUrl ?? "",
    status: existing?.status ?? "DISPATCHED",
    notes: existing?.notes ?? "",
    notifyCustomer: true,
  };
}

export interface AdminOrdersTableProps {
  initialOrders?: AdminOrderDto[];
}

export function AdminOrdersTable({ initialOrders }: AdminOrdersTableProps) {
  const [orders, setOrders] = React.useState<AdminOrderDto[]>(initialOrders ?? []);
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | OrderStatus>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loading, setLoading] = React.useState(!initialOrders);
  const [error, setError] = React.useState<string | null>(null);

  const [expandedOrderId, setExpandedOrderId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<FulfillmentDraft | null>(null);
  const [submittingOrderId, setSubmittingOrderId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    orderId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fetchOrders = React.useCallback(
    async (opts?: { status?: "ALL" | OrderStatus; search?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        const nextStatus = opts?.status ?? statusFilter;
        const nextSearch = opts?.search ?? searchQuery;
        if (nextStatus !== "ALL") params.set("status", nextStatus);
        if (nextSearch.trim()) params.set("search", nextSearch.trim());
        params.set("limit", "100");

        const res = await fetch(`/api/admin/orders?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json().catch(() => null)) as {
          orders?: AdminOrderDto[];
          error?: string;
        } | null;

        if (!res.ok) {
          throw new Error(data?.error ?? "Unable to load orders.");
        }

        setOrders(data?.orders ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load orders.");
      } finally {
        setLoading(false);
      }
    },
    [searchQuery, statusFilter]
  );

  React.useEffect(() => {
    if (!initialOrders) {
      void fetchOrders();
    }
  }, [initialOrders, fetchOrders]);

  function handleToggleExpand(order: AdminOrderDto) {
    if (expandedOrderId === order.id) {
      setExpandedOrderId(null);
      setDraft(null);
      return;
    }
    setExpandedOrderId(order.id);
    setDraft(buildDraftFromOrder(order));
    setFeedback(null);
  }

  function handleKindChange(order: AdminOrderDto, nextKind: FulfillmentKind) {
    setDraft(buildDraftFromOrder(order, nextKind));
  }

  async function handleSaveFulfillment(order: AdminOrderDto, event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;

    setSubmittingOrderId(order.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/fulfillment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillmentKind: draft.fulfillmentKind,
          carrier: draft.carrier.trim() || null,
          trackingNumber: draft.trackingNumber.trim() || null,
          trackingUrl: draft.trackingUrl.trim() || "",
          status: draft.status,
          notes: draft.notes.trim() || null,
          notifyCustomer: draft.notifyCustomer,
        }),
      });

      const payload = (await res.json().catch(() => null)) as
        (UpsertFulfillmentResult & { error?: string }) | null;

      if (!res.ok || !payload?.fulfillment) {
        throw new Error(payload?.error ?? "Failed to update fulfillment.");
      }

      const saved = payload.fulfillment;

      setOrders((prev) =>
        prev.map((item) => {
          if (item.id !== order.id) return item;
          const remaining = item.fulfillments.filter((f) => f.id !== saved.id);
          const nextFulfillments = [saved, ...remaining];
          return {
            ...item,
            status: payload.orderStatus,
            fulfillments: nextFulfillments,
            latestFulfillments: {
              SAMAGRI_SHIPMENT:
                saved.fulfillmentKind === "SAMAGRI_SHIPMENT"
                  ? saved
                  : item.latestFulfillments.SAMAGRI_SHIPMENT,
              PRASADAM_DISPATCH:
                saved.fulfillmentKind === "PRASADAM_DISPATCH"
                  ? saved
                  : item.latestFulfillments.PRASADAM_DISPATCH,
            },
          };
        })
      );

      setFeedback({
        orderId: order.id,
        type: "success",
        message: `${
          saved.fulfillmentKind === "PRASADAM_DISPATCH" ? "Prasadam dispatch" : "Samagri shipment"
        } saved as ${saved.status}.${
          payload.emailSent ? " Customer notification email queued." : ""
        }`,
      });
    } catch (err) {
      setFeedback({
        orderId: order.id,
        type: "error",
        message: err instanceof Error ? err.message : "Could not save fulfillment update.",
      });
    } finally {
      setSubmittingOrderId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {ORDER_STATUS_FILTERS.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.value);
                    void fetchOrders({ status: opt.value });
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

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchOrders({ search: searchQuery });
            }}
            className="flex w-full items-center gap-2 lg:w-auto"
          >
            <div className="relative flex-1 lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Order #, devotee, GSTIN, invoice #…"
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
              onClick={() => void fetchOrders()}
              aria-label="Refresh orders"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          </form>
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

      {/* Orders List */}
      <Card className="overflow-hidden p-0">
        {loading && orders.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-saffron" />
            Loading orders &amp; fulfillment ledger…
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center">
            <Package className="mx-auto h-9 w-9 text-ink-muted/50" />
            <p className="mt-3 font-serif text-lg font-bold text-ink">No matching orders found</p>
            <p className="mt-1 text-sm text-ink-muted">
              Try clearing your search or switching the order status filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sand-border">
            {orders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const samagri = order.latestFulfillments.SAMAGRI_SHIPMENT;
              const prasadam = order.latestFulfillments.PRASADAM_DISPATCH;
              const invoiceDirectUrl = `/api/invoices/${encodeURIComponent(order.id)}/download?direct=1`;

              return (
                <div key={order.id} className="bg-surface transition-colors">
                  <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Left: Order + Customer + B2B Badge */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-ink">
                          {order.orderNumber}
                        </span>
                        <Badge variant={getOrderStatusBadgeVariant(order.status)}>
                          {order.status.replace(/_/g, " ")}
                        </Badge>
                        {order.buyerGstin ? (
                          <Badge
                            variant="trust"
                            title={order.buyerLegalName ?? order.buyerGstin}
                            className="font-mono text-[11px]"
                          >
                            <Building2 className="h-3 w-3" />
                            B2B · {order.buyerGstin}
                          </Badge>
                        ) : null}
                        <Badge variant="neutral" className="text-[11px]">
                          {order.taxBreakdown.mode === "ZERO_RATED_EXPORT"
                            ? "USD Export (LUT)"
                            : order.taxBreakdown.mode === "INTRA_STATE_GST"
                              ? "Intra-State GST"
                              : "Inter-State IGST"}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                        <span className="font-semibold text-ink">{order.customerName}</span>
                        <span>{order.customerEmail}</span>
                        {order.buyerLegalName ? (
                          <span className="text-teal-trust">Entity: {order.buyerLegalName}</span>
                        ) : null}
                        <span>• {formatDateIst(order.createdAt)}</span>
                      </div>

                      {/* Items & Current Fulfillment Pills */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        <span className="rounded-md bg-sand px-2 py-0.5 font-medium text-ink">
                          {order.items.length} {order.items.length === 1 ? "item" : "items"}:{" "}
                          {order.items
                            .slice(0, 2)
                            .map((i) => `${i.title} ×${i.quantity}`)
                            .join(", ")}
                          {order.items.length > 2 ? ` +${order.items.length - 2} more` : ""}
                        </span>

                        {samagri ? (
                          <Badge variant={getFulfillmentBadgeVariant(samagri.status)}>
                            <Truck className="h-3 w-3" />
                            Samagri: {samagri.status}
                            {samagri.trackingNumber ? ` (${samagri.trackingNumber})` : ""}
                          </Badge>
                        ) : order.requiresShipping ? (
                          <Badge variant="neutral">
                            <Package className="h-3 w-3" />
                            Samagri Pending
                          </Badge>
                        ) : null}

                        {prasadam ? (
                          <Badge variant={getFulfillmentBadgeVariant(prasadam.status)}>
                            <Sparkles className="h-3 w-3" />
                            Prasadam: {prasadam.status}
                            {prasadam.trackingNumber ? ` (${prasadam.trackingNumber})` : ""}
                          </Badge>
                        ) : order.prasadamAddress ? (
                          <Badge variant="neutral">
                            <Sparkles className="h-3 w-3" />
                            Prasadam Pending
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    {/* Right: Amount + Invoice PDF + Expand Fulfillment */}
                    <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
                      <div className="text-left lg:text-right">
                        <p className="font-serif text-lg font-bold text-ink">
                          {formatMoney(order.totalMinor, order.currency)}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          Tax: {formatMoney(order.taxMinor, order.currency)} ·{" "}
                          {order.paymentProvider.toUpperCase()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {order.invoiceNumber ? (
                          <a
                            href={invoiceDirectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sand-border bg-canvas px-3 text-xs font-semibold text-ink transition-colors hover:border-saffron hover:text-saffron"
                            title={`Download ${order.invoiceNumber} PDF`}
                          >
                            <Download className="h-3.5 w-3.5 text-saffron" />
                            <span className="font-mono">{order.invoiceNumber}</span>
                          </a>
                        ) : (
                          <span className="text-xs text-ink-muted/70">No invoice</span>
                        )}

                        <Button
                          type="button"
                          variant={isExpanded ? "secondary" : "primary"}
                          size="sm"
                          onClick={() => handleToggleExpand(order)}
                        >
                          <Truck className="h-3.5 w-3.5" />
                          Fulfill
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Inline Fulfillment & Order Details Panel */}
                  {isExpanded && draft ? (
                    <div className="border-t border-sand-border bg-canvas/80 px-4 py-5 sm:px-6">
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* Left Column: Addresses + Line Items */}
                        <div className="space-y-4 lg:col-span-5">
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                              Order Line Items
                            </h4>
                            <ul className="mt-2 space-y-1.5 rounded-lg border border-sand-border bg-surface p-3 text-xs">
                              {order.items.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-start justify-between gap-2 border-b border-sand-border/60 pb-1.5 last:border-0 last:pb-0"
                                >
                                  <div>
                                    <p className="font-semibold text-ink">{item.title}</p>
                                    <p className="text-[11px] text-ink-muted">
                                      {item.variantName} · SKU {item.sku}
                                      {item.hsnSacCode ? ` · HSN/SAC ${item.hsnSacCode}` : ""}
                                    </p>
                                  </div>
                                  <span className="shrink-0 font-mono font-semibold text-ink">
                                    ×{item.quantity} ·{" "}
                                    {formatMoney(item.lineTotalMinor, order.currency)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {order.shippingAddress ? (
                              <div className="rounded-lg border border-sand-border bg-surface p-3 text-xs">
                                <p className="font-bold text-ink">Samagri Shipping Address</p>
                                <p className="mt-1 text-ink-muted">
                                  {order.shippingAddress.fullName} ({order.shippingAddress.phone})
                                  <br />
                                  {order.shippingAddress.line1}
                                  {order.shippingAddress.line2
                                    ? `, ${order.shippingAddress.line2}`
                                    : ""}
                                  <br />
                                  {order.shippingAddress.city}, {order.shippingAddress.stateCode}{" "}
                                  {order.shippingAddress.postalCode}
                                </p>
                              </div>
                            ) : null}

                            {order.prasadamAddress ? (
                              <div className="rounded-lg border border-sand-border bg-surface p-3 text-xs">
                                <p className="font-bold text-ink">Prasadam Delivery Address</p>
                                <p className="mt-1 text-ink-muted">
                                  {order.prasadamAddress.fullName} ({order.prasadamAddress.phone})
                                  <br />
                                  {order.prasadamAddress.line1}
                                  {order.prasadamAddress.line2
                                    ? `, ${order.prasadamAddress.line2}`
                                    : ""}
                                  <br />
                                  {order.prasadamAddress.city}, {order.prasadamAddress.stateCode}{" "}
                                  {order.prasadamAddress.postalCode}
                                </p>
                              </div>
                            ) : null}
                          </div>

                          {order.fulfillments.length > 0 ? (
                            <div className="rounded-lg border border-sand-border bg-surface p-3 text-xs">
                              <p className="font-bold text-ink">Recorded Dispatches</p>
                              <div className="mt-2 space-y-2">
                                {order.fulfillments.map((f) => (
                                  <div
                                    key={f.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-canvas px-2.5 py-2"
                                  >
                                    <div>
                                      <span className="font-semibold text-ink">
                                        {f.fulfillmentKind === "PRASADAM_DISPATCH"
                                          ? "Prasadam"
                                          : "Samagri"}
                                      </span>{" "}
                                      ·{" "}
                                      <span className="text-saffron font-semibold">{f.status}</span>
                                      {f.carrier || f.trackingNumber ? (
                                        <p className="text-[11px] text-ink-muted">
                                          {[f.carrier, f.trackingNumber]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </p>
                                      ) : null}
                                    </div>
                                    {f.trackingUrl ? (
                                      <a
                                        href={f.trackingUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-saffron hover:underline"
                                      >
                                        Track
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>

                        {/* Right Column: Inline Fulfillment Upsert Form */}
                        <form
                          onSubmit={(e) => void handleSaveFulfillment(order, e)}
                          className="space-y-4 rounded-xl border border-sand-border bg-surface p-4 sm:p-5 lg:col-span-7"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-serif text-base font-bold text-ink">
                              Update Shipment / Prasadam Dispatch
                            </h4>
                            <span className="text-xs text-ink-muted">
                              Audited &amp; synced to devotee account
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label htmlFor={`kind-${order.id}`}>Fulfillment Kind</Label>
                              <select
                                id={`kind-${order.id}`}
                                value={draft.fulfillmentKind}
                                onChange={(e) =>
                                  handleKindChange(order, e.target.value as FulfillmentKind)
                                }
                                className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                              >
                                {FULFILLMENT_KIND_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1.5">
                              <Label htmlFor={`status-${order.id}`}>Dispatch Status</Label>
                              <select
                                id={`status-${order.id}`}
                                value={draft.status}
                                onChange={(e) =>
                                  setDraft((prev) =>
                                    prev
                                      ? { ...prev, status: e.target.value as FulfillmentStatus }
                                      : prev
                                  )
                                }
                                className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                              >
                                {FULFILLMENT_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1.5">
                              <Label htmlFor={`carrier-${order.id}`}>Courier / Carrier</Label>
                              <Input
                                id={`carrier-${order.id}`}
                                value={draft.carrier}
                                onChange={(e) =>
                                  setDraft((prev) =>
                                    prev ? { ...prev, carrier: e.target.value } : prev
                                  )
                                }
                                placeholder="BlueDart, Delhivery, India Post…"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <Label htmlFor={`tracking-${order.id}`}>Tracking Number (AWB)</Label>
                              <Input
                                id={`tracking-${order.id}`}
                                value={draft.trackingNumber}
                                onChange={(e) =>
                                  setDraft((prev) =>
                                    prev ? { ...prev, trackingNumber: e.target.value } : prev
                                  )
                                }
                                placeholder="e.g. BD123456789IN"
                              />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                              <Label htmlFor={`tracking-url-${order.id}`}>
                                Tracking URL (optional)
                              </Label>
                              <Input
                                id={`tracking-url-${order.id}`}
                                type="url"
                                value={draft.trackingUrl}
                                onChange={(e) =>
                                  setDraft((prev) =>
                                    prev ? { ...prev, trackingUrl: e.target.value } : prev
                                  )
                                }
                                placeholder="https://www.bluedart.com/tracking?..."
                              />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                              <Label htmlFor={`notes-${order.id}`}>Dispatch Notes</Label>
                              <textarea
                                id={`notes-${order.id}`}
                                rows={2}
                                value={draft.notes}
                                onChange={(e) =>
                                  setDraft((prev) =>
                                    prev ? { ...prev, notes: e.target.value } : prev
                                  )
                                }
                                placeholder="Packed with Panchamrit & sacred Vibhuti…"
                                className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                              />
                            </div>
                          </div>

                          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                              <input
                                type="checkbox"
                                checked={draft.notifyCustomer}
                                onChange={(e) =>
                                  setDraft((prev) =>
                                    prev ? { ...prev, notifyCustomer: e.target.checked } : prev
                                  )
                                }
                                className="h-4 w-4 rounded border-sand-border accent-saffron"
                              />
                              Email shipment / Prasadam tracking update to devotee
                            </label>

                            <Button
                              type="submit"
                              variant="primary"
                              size="sm"
                              disabled={submittingOrderId === order.id}
                            >
                              {submittingOrderId === order.id ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Saving…
                                </>
                              ) : (
                                <>
                                  <Send className="h-3.5 w-3.5" />
                                  Save Fulfillment
                                </>
                              )}
                            </Button>
                          </div>

                          {feedback && feedback.orderId === order.id ? (
                            <div
                              role="status"
                              className={cn(
                                "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                                feedback.type === "success"
                                  ? "border-teal-trust/30 bg-teal-soft text-teal-trust"
                                  : "border-red-200 bg-red-50 text-red-800"
                              )}
                            >
                              {feedback.type === "success" ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                              ) : null}
                              {feedback.message}
                            </div>
                          ) : null}
                        </form>
                      </div>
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
