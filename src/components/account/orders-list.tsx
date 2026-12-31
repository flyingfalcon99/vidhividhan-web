"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Calendar, Receipt, ShoppingBag } from "lucide-react";
import { InvoiceDownloadButton } from "@/components/invoicing/invoice-download-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { OrderStatus } from "@/db/schema/commerce";
import { formatCurrencyMinorUnits } from "@/modules/catalog/catalog.types";
import type { OrderDetailDto } from "@/modules/checkout/checkout.types";

export interface OrdersListProps {
  orders: OrderDetailDto[];
}

const INVOICE_ELIGIBLE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "PAID",
  "PROCESSING",
  "FULFILLED",
]);

function getOrderStatusBadge(status: OrderStatus): {
  label: string;
  variant: "saffron" | "trust" | "neutral" | "dark";
} {
  switch (status) {
    case "PAID":
      return { label: "Paid", variant: "trust" };
    case "PROCESSING":
      return { label: "Processing", variant: "saffron" };
    case "FULFILLED":
      return { label: "Fulfilled", variant: "trust" };
    case "PENDING_PAYMENT":
      return { label: "Pending Payment", variant: "saffron" };
    case "CANCELLED":
      return { label: "Cancelled", variant: "neutral" };
    case "REFUNDED":
      return { label: "Refunded", variant: "neutral" };
  }
}

function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function OrdersList({ orders }: OrdersListProps) {
  if (orders.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron-soft text-saffron">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <CardTitle className="mt-4">No Orders Placed Yet</CardTitle>
        <CardDescription className="mx-auto mt-1.5 max-w-md">
          Your Pooja bookings, Vedic consultations, astrology reports, and Pooja Samagri orders
          along with downloadable GST tax invoices will appear here.
        </CardDescription>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/pujas"
            className="inline-flex items-center gap-1.5 rounded-lg bg-saffron px-4 py-2.5 text-sm font-semibold text-white hover:bg-saffron-hover"
          >
            Explore Online Poojas
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-saffron hover:text-saffron"
          >
            Browse Samagri Shop
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((ord) => {
        const statusInfo = getOrderStatusBadge(ord.status);
        const canDownloadInvoice = INVOICE_ELIGIBLE_STATUSES.has(ord.status);
        const invoiceType = ord.currency === "USD" ? "EXPORT_RECEIPT_USD" : "TAX_INVOICE_INR";

        return (
          <Card key={ord.id} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/booking/${encodeURIComponent(ord.id)}`}
                    className="font-serif text-lg font-bold text-ink hover:text-saffron"
                  >
                    Order #{ord.orderNumber}
                  </Link>
                  <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                  {ord.buyerGstin ? (
                    <Badge variant="neutral" className="gap-1 font-mono text-[11px]">
                      <Building2 className="h-3 w-3 text-saffron" />
                      GSTIN: {ord.buyerGstin}
                    </Badge>
                  ) : null}
                </div>
                <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-saffron" />
                    {formatOrderDate(ord.createdAt)}
                  </span>
                  <span>·</span>
                  <span>
                    {ord.items.length} {ord.items.length === 1 ? "item" : "items"}
                  </span>
                  <span>·</span>
                  <span>{ord.currency}</span>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs font-medium text-ink-muted">Order Total</p>
                <p className="font-serif text-xl font-bold text-ink tabular-nums">
                  {formatCurrencyMinorUnits(ord.totalMinor, ord.currency)}
                </p>
              </div>
            </div>

            {/* Order Items List */}
            <ul className="mt-3 divide-y divide-sand/70 text-sm">
              {ord.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{item.title}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {item.variantName} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-ink tabular-nums">
                    {formatCurrencyMinorUnits(item.lineTotalMinor, ord.currency)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Footer Actions */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
              <div className="flex flex-wrap items-center gap-3">
                {canDownloadInvoice ? (
                  <InvoiceDownloadButton
                    orderId={ord.id}
                    invoiceType={invoiceType}
                    variant="outline"
                    size="sm"
                  />
                ) : (
                  <span className="text-xs text-ink-muted">
                    Invoice available once payment is confirmed.
                  </span>
                )}
              </div>

              <Link
                href={`/booking/${encodeURIComponent(ord.id)}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-saffron/40 bg-surface px-3.5 py-2 text-xs font-semibold text-saffron transition-colors hover:bg-saffron hover:text-white"
              >
                <Receipt className="h-3.5 w-3.5" />
                View Receipt
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
