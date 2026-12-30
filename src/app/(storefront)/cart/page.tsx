"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getArchetypeLabel, getCatalogItemHref } from "@/modules/catalog/catalog.types";

export default function CartPage() {
  const { cart, loading, updateQuantity, removeItem, applyCoupon, removeCoupon } = useCart();
  const [couponInput, setCouponInput] = React.useState("");
  const [couponMsg, setCouponMsg] = React.useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );
  const [couponBusy, setCouponBusy] = React.useState(false);

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponInput.trim();
    if (!code) return;
    setCouponBusy(true);
    setCouponMsg(null);
    try {
      const res = await applyCoupon(code);
      if (res.ok) {
        setCouponInput("");
        setCouponMsg({ type: "ok", text: `Coupon ${code.toUpperCase()} applied.` });
      } else {
        setCouponMsg({ type: "error", text: res.error ?? "Invalid coupon code." });
      }
    } finally {
      setCouponBusy(false);
    }
  }

  async function handleRemoveCoupon() {
    setCouponBusy(true);
    setCouponMsg(null);
    try {
      await removeCoupon();
    } finally {
      setCouponBusy(false);
    }
  }

  if (loading && !cart) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="h-48 animate-pulse rounded-2xl border border-sand-border bg-surface" />
      </div>
    );
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-saffron-soft text-saffron">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-serif text-3xl font-bold text-ink">Your Sacred Cart is Empty</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Explore online pujas, astrology &amp; Vastu consultations, or authentic pooja samagri to
          begin your booking.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "md" })}>
            Explore Online Poojas
          </Link>
          <Link
            href="/consultations"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            Astrology &amp; Vastu
          </Link>
          <Link href="/shop" className={buttonVariants({ variant: "outline", size: "md" })}>
            Samagri Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand-border pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-saffron">Sacred Bag</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-ink">Your Cart</h1>
        </div>
        <p className="text-sm text-ink-muted">
          {cart?.itemCount} {cart?.itemCount === 1 ? "item" : "items"} · Displayed in{" "}
          <strong className="text-ink">{cart?.currency}</strong>
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-7">
          {items.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="saffron">{getArchetypeLabel(item.archetype)}</Badge>
                    <span className="text-xs text-ink-muted">SKU: {item.sku}</span>
                  </div>
                  <Link
                    href={getCatalogItemHref(item.archetype, item.slug)}
                    className="mt-2 block font-serif text-lg font-bold text-ink hover:text-saffron"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-sm text-ink-muted">{item.variantName}</p>
                </div>

                <div className="text-right">
                  <div className="font-semibold text-ink tabular-nums">
                    {item.lineDisplayFormatted}
                  </div>
                  <div className="text-xs text-ink-muted tabular-nums">
                    {item.unitDisplayFormatted} each
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-sand pt-4">
                <div className="inline-flex items-center rounded-lg border border-sand-border bg-canvas">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                    className="flex h-8 w-8 items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                    className="flex h-8 w-8 items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void removeItem(item.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </Card>
          ))}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
          <Card className="p-6">
            <h2 className="font-serif text-xl font-bold text-ink">Order Summary</h2>

            <form onSubmit={(e) => void handleApplyCoupon(e)} className="mt-5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Festival / Promo Coupon
              </label>
              {cart?.coupon ? (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-teal-trust/30 bg-teal-soft px-3.5 py-2.5 text-xs text-teal-trust">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Tag className="h-3.5 w-3.5" />
                    {cart.coupon.code} ({cart.coupon.discountFormatted} off)
                  </span>
                  <button
                    type="button"
                    disabled={couponBusy}
                    onClick={() => void handleRemoveCoupon()}
                    className="rounded p-0.5 hover:bg-teal-trust/10 cursor-pointer"
                    aria-label="Remove coupon"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Try SHUBH10 or WELCOME250"
                    className="uppercase"
                  />
                  <Button type="submit" variant="outline" size="md" disabled={couponBusy}>
                    Apply
                  </Button>
                </div>
              )}
              {couponMsg ? (
                <p
                  className={`mt-2 text-xs font-medium ${
                    couponMsg.type === "ok" ? "text-teal-trust" : "text-red-700"
                  }`}
                >
                  {couponMsg.text}
                </p>
              ) : null}
            </form>

            <dl className="mt-6 space-y-2.5 border-t border-sand-border pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-semibold text-ink tabular-nums">{cart?.subtotalFormatted}</dd>
              </div>
              {cart && cart.discountMinor > 0 ? (
                <div className="flex justify-between text-teal-trust">
                  <dt>Coupon Discount</dt>
                  <dd className="font-semibold tabular-nums">−{cart.discountFormatted}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-ink-muted">Shipping &amp; GST</dt>
                <dd className="text-xs text-ink-muted">Calculated at checkout</dd>
              </div>
              <div className="flex justify-between border-t border-sand pt-3 text-base font-bold text-ink">
                <dt>Estimated Total</dt>
                <dd className="tabular-nums">{cart?.estimatedTotalFormatted}</dd>
              </div>
            </dl>

            {cart?.requiresShipping ? (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-sand/70 p-3 text-xs text-ink-muted">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-saffron" />
                <span>
                  Physical samagri items included — free shipping on India orders above ₹2,500
                  (global orders above $120).
                </span>
              </div>
            ) : null}

            <Link
              href="/checkout"
              className={`${buttonVariants({ variant: "primary", size: "lg" })} mt-6 w-full`}
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
