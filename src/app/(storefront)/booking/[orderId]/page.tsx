import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, FileText, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrencyMinorUnits, getArchetypeLabel } from "@/modules/catalog/catalog.types";
import { getOrderById } from "@/modules/checkout/checkout.service";
import { unscaleFxRate } from "@/modules/currency/currency.types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking & Order Confirmation",
};

interface PageProps {
  params: Promise<{ orderId: string }>;
}

export default async function BookingConfirmationPage({ params }: PageProps) {
  const { orderId } = await params;
  const order = await getOrderById(orderId);

  if (!order) {
    notFound();
  }

  const fmt = (minor: number) => formatCurrencyMinorUnits(minor, order.currency);
  const isPaid = order.status === "PAID" || order.status === "FULFILLED";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#161b2e] via-[#242140] to-[#4a2511] px-6 py-8 text-white sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge
              variant={isPaid ? "trust" : "saffron"}
              className={isPaid ? "bg-emerald-500/20 text-emerald-200 border-emerald-300/40" : ""}
            >
              {isPaid ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              {order.status.replace("_", " ")}
            </Badge>
            <span className="font-mono text-xs text-amber-200">{order.orderNumber}</span>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold text-white">
            {isPaid ? "Namaste! Your Booking is Confirmed" : "Order Created — Awaiting Payment"}
          </h1>
          <p className="mt-2 text-sm text-slate-200">
            Confirmation for <strong>{order.customerName}</strong> ({order.customerEmail}) · Locked
            in <strong>{order.currency}</strong> (FX: 1 USD = ₹
            {unscaleFxRate(order.fxRateScaled).toFixed(2)})
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {/* Frozen Line Items */}
          <div>
            <h2 className="font-serif text-lg font-bold text-ink">Order Items</h2>
            <div className="mt-3 divide-y divide-sand rounded-xl border border-sand-border">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="saffron">{getArchetypeLabel(item.archetype)}</Badge>
                      <span className="font-mono text-[11px] text-ink-muted">{item.sku}</span>
                      {item.hsnSacCode ? (
                        <span className="text-[11px] text-ink-muted">
                          HSN/SAC: {item.hsnSacCode}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 font-semibold text-ink">{item.title}</p>
                    <p className="text-xs text-ink-muted">
                      {item.variantName} × {item.quantity} ({fmt(item.unitPriceMinor)} each)
                    </p>
                  </div>
                  <div className="text-right font-semibold text-ink tabular-nums">
                    {fmt(item.lineTotalMinor)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals & Tax Breakdown */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-sand-border bg-canvas p-5 text-sm">
              <h3 className="flex items-center gap-1.5 font-semibold text-ink">
                <FileText className="h-4 w-4 text-saffron" />
                Payment &amp; Tax Snapshot
              </h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="font-semibold tabular-nums">{fmt(order.subtotalMinor)}</dd>
                </div>
                {order.discountMinor > 0 ? (
                  <div className="flex justify-between text-teal-trust">
                    <dt>Discount ({order.couponCode})</dt>
                    <dd className="font-semibold tabular-nums">−{fmt(order.discountMinor)}</dd>
                  </div>
                ) : null}
                {order.requiresShipping ? (
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Shipping</dt>
                    <dd className="font-semibold tabular-nums">
                      {order.shippingMinor === 0 ? "Free" : fmt(order.shippingMinor)}
                    </dd>
                  </div>
                ) : null}
                {order.taxBreakdown.mode === "INTRA_STATE_GST" ? (
                  <>
                    <div className="flex justify-between text-ink-muted">
                      <dt>CGST ({order.taxBreakdown.sellerStateCode})</dt>
                      <dd className="tabular-nums">{fmt(order.taxBreakdown.cgstMinor)}</dd>
                    </div>
                    <div className="flex justify-between text-ink-muted">
                      <dt>SGST ({order.taxBreakdown.sellerStateCode})</dt>
                      <dd className="tabular-nums">{fmt(order.taxBreakdown.sgstMinor)}</dd>
                    </div>
                  </>
                ) : order.taxBreakdown.mode === "INTER_STATE_GST" ? (
                  <div className="flex justify-between text-ink-muted">
                    <dt>
                      IGST ({order.taxBreakdown.sellerStateCode} →{" "}
                      {order.taxBreakdown.buyerStateCode})
                    </dt>
                    <dd className="tabular-nums">{fmt(order.taxBreakdown.igstMinor)}</dd>
                  </div>
                ) : (
                  <div className="flex justify-between text-teal-trust">
                    <dt>Zero-Rated USD Export</dt>
                    <dd className="tabular-nums">{fmt(0)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-sand-border pt-2.5 text-sm font-bold text-ink">
                  <dt>Total Paid</dt>
                  <dd className="tabular-nums">{fmt(order.totalMinor)}</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-4">
              {order.shippingAddress ? (
                <div className="rounded-xl border border-sand-border bg-canvas p-5 text-xs">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <MapPin className="h-4 w-4 text-saffron" />
                    Shipping Destination
                  </h3>
                  <p className="mt-2 font-medium text-ink">{order.shippingAddress.fullName}</p>
                  <p className="text-ink-muted">
                    {order.shippingAddress.line1}
                    {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
                  </p>
                  <p className="text-ink-muted">
                    {order.shippingAddress.city}, {order.shippingAddress.stateCode}{" "}
                    {order.shippingAddress.postalCode} ({order.shippingAddress.countryCode})
                  </p>
                </div>
              ) : null}

              <div className="rounded-xl border border-saffron/25 bg-saffron-soft/60 p-5 text-xs">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Sparkles className="h-4 w-4 text-saffron" />
                  Next: Sankalp &amp; GST Invoice PDF (Phase 3)
                </h3>
                <p className="mt-1.5 leading-relaxed text-ink-muted">
                  Your immutable order snapshot is saved in Neon PostgreSQL. Personalized Sankalp
                  Gotra/Nakshatra intake, Muhurat slot selection, and downloadable GST PDF invoices
                  plug directly into this order in Phase 3.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-border pt-6">
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="h-4 w-4 text-teal-trust" />
              Provider: {order.paymentProvider} · Ref: {order.providerPaymentId ?? "pending"}
            </span>
            <div className="flex flex-wrap gap-3">
              <Link href="/account" className={buttonVariants({ variant: "outline", size: "sm" })}>
                View in My Account
              </Link>
              <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "sm" })}>
                Continue Exploring
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
