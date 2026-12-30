import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Gift,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ReportDownloadButton } from "@/components/astrology/report-download-button";
import { InvoiceDownloadButton } from "@/components/invoicing/invoice-download-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDb } from "@/db";
import { digitalEntitlement, ritualBooking } from "@/db/schema/booking";
import { invoice } from "@/db/schema/invoicing";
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

  const db = getDb();
  const [bookings, entitlements, invoices] = await Promise.all([
    db.select().from(ritualBooking).where(eq(ritualBooking.orderId, order.id)),
    db.select().from(digitalEntitlement).where(eq(digitalEntitlement.orderId, order.id)),
    db.select().from(invoice).where(eq(invoice.orderId, order.id)).limit(1),
  ]);

  const orderInvoice = invoices[0] ?? null;
  const fmt = (minor: number) => formatCurrencyMinorUnits(minor, order.currency);
  const isPaid =
    order.status === "PAID" || order.status === "PROCESSING" || order.status === "FULFILLED";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] px-6 py-8 text-white sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge
              variant={isPaid ? "trust" : "saffron"}
              className={isPaid ? "border-emerald-300/40 bg-emerald-500/20 text-emerald-200" : ""}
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
          <p className="mt-2 text-sm text-amber-50/85">
            Confirmation for <strong>{order.customerName}</strong> ({order.customerEmail}) · Locked
            in <strong>{order.currency}</strong> (FX: 1 USD = ₹
            {unscaleFxRate(order.fxRateScaled).toFixed(2)})
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {/* Actionable Phase 3 Ritual & Consultation Bookings */}
          {bookings.length > 0 ? (
            <div className="rounded-2xl border border-saffron/30 bg-saffron-soft/60 p-5">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-saffron" />
                <h2 className="font-serif text-lg font-bold text-ink">
                  Your Ritual &amp; Consultation Bookings
                </h2>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Select your preferred auspicious Muhurat slot and complete your Sankalp, birth, or
                Vastu details below.
              </p>
              <div className="mt-4 space-y-3">
                {bookings.map((bk) => {
                  const matchedItem = order.items.find((i) => i.id === bk.orderItemId);
                  return (
                    <div
                      key={bk.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-border bg-surface p-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-saffron">
                            {bk.bookingCode}
                          </span>
                          <Badge variant={bk.status === "PENDING_INTAKE" ? "saffron" : "trust"}>
                            {bk.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="mt-1 font-semibold text-ink">
                          {matchedItem?.title ?? "Sacred Ritual Booking"}
                        </p>
                        {bk.scheduledAt ? (
                          <p className="text-xs text-ink-muted">
                            Scheduled: {bk.scheduledAt.toLocaleString("en-IN")}
                          </p>
                        ) : (
                          <p className="text-xs text-ink-muted">
                            Action needed: Choose Muhurat slot &amp; enter Sankalp details
                          </p>
                        )}
                      </div>
                      <Link
                        href={`/bookings/${bk.bookingCode}/intake`}
                        className={buttonVariants({ variant: "primary", size: "sm" })}
                      >
                        {bk.status === "PENDING_INTAKE"
                          ? "Complete Sankalp & Muhurat"
                          : "View / Update Intake"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Entitled Commercial Astrology Reports */}
          {entitlements.length > 0 ? (
            <div className="rounded-2xl border border-sand-border bg-canvas p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-saffron" />
                <h2 className="font-serif text-lg font-bold text-ink">
                  Your Commercial Astrology Reports
                </h2>
              </div>
              <div className="mt-3 space-y-3">
                {entitlements.map((ent) => {
                  const matchedItem = order.items.find((i) => i.id === ent.orderItemId);
                  return (
                    <div
                      key={ent.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-border bg-surface p-4"
                    >
                      <div>
                        <span className="font-mono text-xs font-semibold text-saffron">
                          {ent.entitlementCode}
                        </span>
                        <p className="font-semibold text-ink">
                          {matchedItem?.title ?? "Vedic Astrology Report"}
                        </p>
                        <p className="text-xs text-ink-muted">
                          Style: {ent.chartStyle.replace("_", " ")} · Status: {ent.status}
                        </p>
                      </div>
                      <ReportDownloadButton
                        entitlementId={ent.id}
                        reportTitle={matchedItem?.title ?? ent.entitlementCode}
                        entitlementStatus={ent.status}
                        size="sm"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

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

          {/* Totals, GST Invoice PDF & Addresses */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-sand-border bg-canvas p-5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-semibold text-ink">
                  <FileText className="h-4 w-4 text-saffron" />
                  Payment &amp; Tax Snapshot
                </h3>
                {orderInvoice ? (
                  <span className="font-mono text-[11px] font-semibold text-saffron">
                    {orderInvoice.invoiceNumber}
                  </span>
                ) : null}
              </div>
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

              {isPaid ? (
                <div className="mt-4 border-t border-sand-border pt-4">
                  <InvoiceDownloadButton
                    orderId={order.id}
                    invoiceNumber={orderInvoice?.invoiceNumber}
                    invoiceType={orderInvoice?.invoiceType}
                    size="sm"
                    variant="outline"
                    className="w-full"
                  />
                </div>
              ) : null}
            </div>

            <div className="space-y-4">
              {order.buyerGstin || order.buyerLegalName ? (
                <div className="rounded-xl border border-sand-border bg-canvas p-5 text-xs">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Building2 className="h-4 w-4 text-saffron" />
                    B2B GST Billing Profile
                  </h3>
                  {order.buyerLegalName ? (
                    <p className="mt-2 font-semibold text-ink">{order.buyerLegalName}</p>
                  ) : null}
                  {order.buyerGstin ? (
                    <p className="font-mono text-ink-muted">GSTIN: {order.buyerGstin}</p>
                  ) : null}
                  {order.buyerRegisteredAddress ? (
                    <p className="mt-1 text-ink-muted">
                      {order.buyerRegisteredAddress.line1}, {order.buyerRegisteredAddress.city}{" "}
                      {order.buyerRegisteredAddress.postalCode}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {order.shippingAddress ? (
                <div className="rounded-xl border border-sand-border bg-canvas p-5 text-xs">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <MapPin className="h-4 w-4 text-saffron" />
                    Samagri Shipping Destination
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

              {order.prasadamAddress ? (
                <div className="rounded-xl border border-saffron/25 bg-saffron-soft/40 p-5 text-xs">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Gift className="h-4 w-4 text-saffron" />
                    Prasadam Delivery Destination
                  </h3>
                  <p className="mt-2 font-medium text-ink">{order.prasadamAddress.fullName}</p>
                  <p className="text-ink-muted">
                    {order.prasadamAddress.line1}, {order.prasadamAddress.city},{" "}
                    {order.prasadamAddress.stateCode} {order.prasadamAddress.postalCode}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-border pt-6">
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="h-4 w-4 text-teal-trust" />
              Provider: {order.paymentProvider} · Ref: {order.providerPaymentId ?? "pending"}
            </span>
            <div className="flex flex-wrap gap-3">
              <Link href="/account" className={buttonVariants({ variant: "outline", size: "sm" })}>
                My Vidhividhan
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
