"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Gift, Loader2, Lock, ShieldCheck, Truck } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import {
  BillingProfileSelector,
  createEmptyB2BBillingSelection,
  isB2BBillingSelectionValid,
  type B2BBillingSelection,
} from "@/components/invoicing/billing-profile-selector";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { formatCurrencyMinorUnits } from "@/modules/catalog/catalog.types";
import { INDIAN_STATES } from "@/modules/checkout/checkout.types";
import { calculateOrderTaxAndTotals, calculateShippingMinor } from "@/modules/checkout/tax.service";

import type { BillingProfileDto } from "@/modules/invoicing/invoicing.types";

interface CheckoutFormProps {
  initialName: string;
  initialEmail: string;
  sellerStateCode: string;
  isRazorpayLive: boolean;
  savedBillingProfiles?: BillingProfileDto[];
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm({
  initialName,
  initialEmail,
  sellerStateCode,
  isRazorpayLive,
  savedBillingProfiles = [],
}: CheckoutFormProps) {
  const router = useRouter();
  const { cart, loading, refreshCart } = useCart();

  const [customerName, setCustomerName] = React.useState(initialName);
  const [customerEmail, setCustomerEmail] = React.useState(initialEmail);
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [billingStateCode, setBillingStateCode] = React.useState("DL");

  // Shipping address fields (required only when cart contains PHYSICAL_PRODUCT)
  const [line1, setLine1] = React.useState("");
  const [line2, setLine2] = React.useState("");
  const [city, setCity] = React.useState("");
  const [postalCode, setPostalCode] = React.useState("");
  const [countryCode, setCountryCode] = React.useState("IN");

  // Phase 3: B2B GST Billing Profile & optional separate Prasadam Delivery Address for Pujas
  const [b2bBilling, setB2bBilling] = React.useState<B2BBillingSelection>(() =>
    createEmptyB2BBillingSelection("DL")
  );
  const [wantsPrasadam, setWantsPrasadam] = React.useState(false);
  const [prasadamLine1, setPrasadamLine1] = React.useState("");
  const [prasadamCity, setPrasadamCity] = React.useState("");
  const [prasadamStateCode, setPrasadamStateCode] = React.useState("DL");
  const [prasadamPostalCode, setPrasadamPostalCode] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (cart?.currency === "USD") {
      setCountryCode("US");
    } else if (cart?.currency === "INR") {
      setCountryCode("IN");
    }
  }, [cart?.currency]);

  if (loading && !cart) {
    return <div className="h-64 animate-pulse rounded-2xl border border-sand-border bg-surface" />;
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Card className="mx-auto max-w-xl p-10 text-center">
        <h1 className="font-serif text-2xl font-bold text-ink">Your cart is empty</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Add a ritual, consultation, or sacred item to proceed with checkout.
        </p>
        <div className="mt-6">
          <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "md" })}>
            Browse Offerings
          </Link>
        </div>
      </Card>
    );
  }

  const shippingMinor = calculateShippingMinor({
    requiresShipping: cart.requiresShipping,
    totalWeightGrams: cart.totalWeightGrams,
    subtotalAfterDiscountMinor: Math.max(0, cart.subtotalMinor - cart.discountMinor),
    currency: cart.currency,
  });

  const hasPujaItems = cart.items.some((i) => i.archetype === "PUJA_RITUAL");
  const activeBillingState = b2bBilling.enabled ? b2bBilling.stateCode : billingStateCode;

  const totals = calculateOrderTaxAndTotals({
    lines: cart.items.map((i) => ({
      id: i.id,
      lineTotalMinor: i.lineDisplayMinor,
      gstRateBps: i.gstRateBps,
    })),
    discountMinor: cart.discountMinor,
    shippingMinor,
    currency: cart.currency,
    sellerStateCode,
    buyerStateCode: cart.currency === "INR" ? activeBillingState : null,
  });

  const fmt = (minor: number) => formatCurrencyMinorUnits(minor, cart.currency);

  async function verifyAndRedirect(payload: {
    orderId: string;
    provider: "razorpay" | "simulated";
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
  }) {
    const verifyRes = await fetch("/api/checkout/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const verifyJson = (await verifyRes.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
    } | null;

    if (!verifyRes.ok || !verifyJson?.ok) {
      throw new Error(verifyJson?.error ?? "Payment verification failed.");
    }

    await refreshCart();
    router.push(`/booking/${payload.orderId}`);
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || !cart) return;

    if (cart.currency === "INR" && b2bBilling.enabled && !isB2BBillingSelectionValid(b2bBilling)) {
      setError(
        "Please complete all required B2B GST billing fields (Legal Name, valid GSTIN & Address)."
      );
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const requestBody = {
        customerName,
        customerEmail,
        customerPhone: customerPhone.trim() || undefined,
        billingStateCode: cart.currency === "INR" ? activeBillingState : undefined,
        ...(cart.currency === "INR" && b2bBilling.enabled
          ? {
              billingProfileId: b2bBilling.billingProfileId,
              buyerGstin: b2bBilling.buyerGstin.trim() || undefined,
              buyerLegalName: b2bBilling.buyerLegalName.trim() || undefined,
              buyerRegisteredAddress: b2bBilling.buyerRegisteredAddress,
            }
          : {}),
        shippingAddress: cart.requiresShipping
          ? {
              fullName: customerName,
              phone: customerPhone || "9999999999",
              line1,
              line2: line2.trim() || undefined,
              city,
              stateCode: cart.currency === "INR" ? activeBillingState : "INTL",
              postalCode,
              countryCode,
            }
          : undefined,
        prasadamAddress:
          hasPujaItems && wantsPrasadam && prasadamLine1.trim()
            ? {
                fullName: customerName,
                phone: customerPhone || "9999999999",
                line1: prasadamLine1.trim(),
                city: prasadamCity.trim() || "New Delhi",
                stateCode: prasadamStateCode,
                postalCode: prasadamPostalCode.trim() || "110001",
                countryCode: "IN",
              }
            : undefined,
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const data = (await res.json().catch(() => null)) as {
        error?: string;
        order?: { id: string; orderNumber: string };
        payment?: {
          provider: "razorpay" | "simulated";
          keyId: string;
          providerOrderId: string;
          amountMinor: number;
          currency: "INR" | "USD";
          orderId: string;
          orderNumber: string;
          customerName: string;
          customerEmail: string;
          customerPhone: string | null;
          simulatedPaymentId?: string;
          simulatedSignature?: string;
        };
      } | null;

      if (!res.ok || !data?.order || !data.payment) {
        throw new Error(data?.error ?? "Could not initialize checkout.");
      }

      const payment = data.payment;

      // Simulated Dev/Staging payment path when Razorpay keys are not configured yet
      if (payment.provider === "simulated") {
        if (!payment.simulatedPaymentId || !payment.simulatedSignature) {
          throw new Error("Simulated payment payload incomplete.");
        }
        await verifyAndRedirect({
          orderId: payment.orderId,
          provider: "simulated",
          providerOrderId: payment.providerOrderId,
          providerPaymentId: payment.simulatedPaymentId,
          signature: payment.simulatedSignature,
        });
        return;
      }

      // Live / Test Razorpay Checkout Modal
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Could not load Razorpay Checkout script. Please retry.");
      }

      const rzp = new window.Razorpay({
        key: payment.keyId,
        amount: payment.amountMinor,
        currency: payment.currency,
        name: "Vidhividhan",
        description: `Order ${payment.orderNumber}`,
        order_id: payment.providerOrderId,
        prefill: {
          name: payment.customerName,
          email: payment.customerEmail,
          contact: payment.customerPhone ?? undefined,
        },
        theme: { color: "#b85314" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyAndRedirect({
              orderId: payment.orderId,
              provider: "razorpay",
              providerOrderId: response.razorpay_order_id,
              providerPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
          } catch (err) {
            setError(err instanceof Error ? err.message : "Payment verification failed.");
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      });

      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleCheckoutSubmit(e)}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
    >
      <div className="space-y-6 lg:col-span-7">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        ) : null}

        <Card className="p-6">
          <h2 className="font-serif text-xl font-bold text-ink">1. Devotee Contact Details</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Booking confirmations, Sankalp reminders, and GST/USD receipts will be sent here.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="chk-name">Full Name</Label>
              <Input
                id="chk-name"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Arjun Sharma"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chk-email">Email Address</Label>
              <Input
                id="chk-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="devotee@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chk-phone">Phone / WhatsApp</Label>
              <Input
                id="chk-phone"
                type="tel"
                required={cart.requiresShipping}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            {cart.currency === "INR" ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="chk-state">Billing State (for GST Calculation)</Label>
                <select
                  id="chk-state"
                  value={billingStateCode}
                  onChange={(e) => setBillingStateCode(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-ink-muted">
                  {billingStateCode === sellerStateCode
                    ? `Intra-state supply (${sellerStateCode}) — split equally into CGST + SGST.`
                    : `Inter-state supply (${sellerStateCode} → ${billingStateCode}) — billed under IGST.`}
                </p>
              </div>
            ) : (
              <div className="sm:col-span-2 rounded-lg border border-teal-trust/25 bg-teal-soft px-3.5 py-2.5 text-xs text-teal-trust">
                International USD order — zero-rated export supply (0% Indian GST).
              </div>
            )}
          </div>
        </Card>

        {cart.requiresShipping ? (
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-saffron" />
              <h2 className="font-serif text-xl font-bold text-ink">2. Shipping Address</h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Required for physical Pooja Samagri &amp; Sacred Store items in your cart.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ship-line1">Address Line 1</Label>
                <Input
                  id="ship-line1"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House / Flat No., Building, Street"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ship-line2">Address Line 2 (Optional)</Label>
                <Input
                  id="ship-line2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Landmark, Sector"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ship-city">City</Label>
                <Input
                  id="ship-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Gurugram"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ship-zip">PIN / ZIP Code</Label>
                <Input
                  id="ship-zip"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="122001"
                />
              </div>
            </div>
          </Card>
        ) : null}

        {cart.currency === "INR" ? (
          <BillingProfileSelector
            value={b2bBilling}
            onChange={setB2bBilling}
            savedProfiles={savedBillingProfiles}
          />
        ) : null}

        {hasPujaItems ? (
          <Card className="p-6">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={wantsPrasadam}
                onChange={(e) => setWantsPrasadam(e.target.checked)}
                className="mt-1 h-4 w-4 accent-saffron"
              />
              <div>
                <span className="flex items-center gap-1.5 font-serif text-base font-bold text-ink">
                  <Gift className="h-4 w-4 text-saffron" />
                  Add Separate Prasadam Delivery Address (Optional)
                </span>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Receive blessed temple Prasadam after your Puja — independent from your billing or
                  Samagri shipping address.
                </p>
              </div>
            </label>

            {wantsPrasadam ? (
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-sand-border pt-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="prasadam-line1">Prasadam Delivery Address</Label>
                  <Input
                    id="prasadam-line1"
                    required
                    value={prasadamLine1}
                    onChange={(e) => setPrasadamLine1(e.target.value)}
                    placeholder="House / Flat No., Street, Locality"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-city">City</Label>
                  <Input
                    id="prasadam-city"
                    required
                    value={prasadamCity}
                    onChange={(e) => setPrasadamCity(e.target.value)}
                    placeholder="Varanasi"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prasadam-zip">PIN Code</Label>
                  <Input
                    id="prasadam-zip"
                    required
                    value={prasadamPostalCode}
                    onChange={(e) => setPrasadamPostalCode(e.target.value)}
                    placeholder="221001"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="prasadam-state">State</Label>
                  <select
                    id="prasadam-state"
                    value={prasadamStateCode}
                    onChange={(e) => setPrasadamStateCode(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 text-sm text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>

      <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-bold text-ink">Order Summary</h2>
            <Badge variant="neutral">{cart.currency}</Badge>
          </div>

          <ul className="mt-4 divide-y divide-sand text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{item.title}</p>
                  <p className="text-xs text-ink-muted">
                    {item.variantName} × {item.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {item.lineDisplayFormatted}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-sand-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="font-semibold tabular-nums">{fmt(totals.subtotalMinor)}</dd>
            </div>
            {totals.discountMinor > 0 ? (
              <div className="flex justify-between text-teal-trust">
                <dt>Coupon ({cart.coupon?.code})</dt>
                <dd className="font-semibold tabular-nums">−{fmt(totals.discountMinor)}</dd>
              </div>
            ) : null}
            {cart.requiresShipping ? (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Shipping</dt>
                <dd className="font-semibold tabular-nums">
                  {totals.shippingMinor === 0 ? "Free" : fmt(totals.shippingMinor)}
                </dd>
              </div>
            ) : null}
            {totals.taxBreakdown.mode === "INTRA_STATE_GST" ? (
              <>
                <div className="flex justify-between text-xs text-ink-muted">
                  <dt>CGST</dt>
                  <dd className="tabular-nums">{fmt(totals.taxBreakdown.cgstMinor)}</dd>
                </div>
                <div className="flex justify-between text-xs text-ink-muted">
                  <dt>SGST</dt>
                  <dd className="tabular-nums">{fmt(totals.taxBreakdown.sgstMinor)}</dd>
                </div>
              </>
            ) : totals.taxBreakdown.mode === "INTER_STATE_GST" ? (
              <div className="flex justify-between text-xs text-ink-muted">
                <dt>IGST</dt>
                <dd className="tabular-nums">{fmt(totals.taxBreakdown.igstMinor)}</dd>
              </div>
            ) : (
              <div className="flex justify-between text-xs text-teal-trust">
                <dt>Export Tax (Zero-Rated USD)</dt>
                <dd className="tabular-nums">{fmt(0)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-sand-border pt-3 text-base font-bold text-ink">
              <dt>Total Payable</dt>
              <dd className="tabular-nums">{fmt(totals.totalMinor)}</dd>
            </div>
          </dl>

          {!isRazorpayLive ? (
            <div className="mt-4 rounded-lg border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
              <p className="font-semibold">Staging Dev Checkout Active</p>
              <p className="mt-0.5 text-amber-900/90">
                Razorpay keys are not set yet — clicking below completes a signed simulated payment
                so you can test the full order confirmation &amp; tax snapshot flow.
              </p>
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="mt-5 w-full"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isRazorpayLive ? (
              <CreditCard className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {submitting
              ? "Processing Payment..."
              : isRazorpayLive
                ? `Pay ${fmt(totals.totalMinor)} via Razorpay`
                : `Complete Test Payment (${fmt(totals.totalMinor)})`}
          </Button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
            <Lock className="h-3.5 w-3.5 text-teal-trust" />
            Immutable price &amp; FX snapshot locked securely on checkout.
          </p>
        </Card>

        <div className="flex items-center gap-2 rounded-xl border border-sand-border bg-surface px-4 py-3 text-xs text-ink-muted">
          <ShieldCheck className="h-4 w-4 shrink-0 text-teal-trust" />
          <span>UPI, Indian Cards, NetBanking &amp; International USD Cards supported.</span>
        </div>
      </aside>
    </form>
  );
}
