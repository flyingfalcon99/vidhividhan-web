"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Flame,
  Loader2,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  getArchetypeLabel,
  getCatalogItemHref,
  type CatalogArchetype,
} from "@/modules/catalog/catalog.types";
import { useCart } from "./cart-provider";

function CartItemThumbnail({
  imageUrl,
  title,
  archetype,
}: {
  imageUrl: string | null;
  title: string;
  archetype: CatalogArchetype;
}) {
  if (imageUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={imageUrl}
        alt={title}
        className="h-16 w-16 shrink-0 rounded-xl border border-sand-border object-cover"
      />
    );
  }

  const themeClass =
    archetype === "PUJA_RITUAL"
      ? "from-[#171a30] via-[#341f35] to-[#7c3512]"
      : archetype === "CONSULTATION"
        ? "from-[#121933] via-[#1f2954] to-[#573f16]"
        : "from-[#271b16] via-[#4a3020] to-[#875529]";

  return (
    <div
      className={cn(
        "flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-sand-border bg-gradient-to-br text-amber-200",
        themeClass
      )}
    >
      {archetype === "PUJA_RITUAL" ? (
        <Flame className="h-6 w-6" />
      ) : archetype === "CONSULTATION" ? (
        <Compass className="h-6 w-6" />
      ) : (
        <Package className="h-6 w-6" />
      )}
    </div>
  );
}

export function CartDrawer() {
  const { cart, isOpen, loading, closeDrawer, updateQuantity, applyCoupon, removeCoupon } =
    useCart();

  const [couponInput, setCouponInput] = React.useState("");
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [couponSubmitting, setCouponSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDrawer();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeDrawer]);

  if (!isOpen) {
    return null;
  }

  const items = cart?.items ?? [];
  const itemCount = cart?.itemCount ?? 0;

  async function handleApplyCoupon(event: React.FormEvent) {
    event.preventDefault();
    setCouponError(null);
    setCouponSubmitting(true);
    try {
      const result = await applyCoupon(couponInput);
      if (result.ok) {
        setCouponInput("");
      } else {
        setCouponError(result.error ?? "Unable to apply coupon.");
      }
    } finally {
      setCouponSubmitting(false);
    }
  }

  async function handleRemoveCoupon() {
    setCouponError(null);
    await removeCoupon();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close cart drawer"
        onClick={closeDrawer}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-sand-border bg-canvas shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand-border bg-surface px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron-soft text-saffron">
              <ShoppingBag className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-serif text-lg font-bold text-ink">Your Sacred Cart</h2>
              <p className="text-xs text-ink-muted">
                {itemCount === 0
                  ? "No offerings selected yet"
                  : `${itemCount} ${itemCount === 1 ? "item" : "items"} · ${cart?.currency ?? "INR"}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-sand hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-sand-border bg-surface text-saffron shadow-xs">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-serif text-lg font-bold text-ink">Your cart is empty</h3>
              <p className="mt-1.5 max-w-xs text-sm text-ink-muted">
                Explore authentic Vedic pujas, Jyotish &amp; Vastu consultations, and temple-grade
                pooja samagri.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href="/pujas"
                  onClick={closeDrawer}
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  Explore Pujas
                </Link>
                <Link
                  href="/shop"
                  onClick={closeDrawer}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Samagri Shop
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <ul className="space-y-3">
                {items.map((item) => {
                  const href = getCatalogItemHref(item.archetype, item.slug);
                  return (
                    <li
                      key={item.id}
                      className="rounded-xl border border-sand-border bg-surface p-3.5 shadow-2xs"
                    >
                      <div className="flex gap-3">
                        <Link href={href} onClick={closeDrawer} className="shrink-0">
                          <CartItemThumbnail
                            imageUrl={item.primaryImageUrl}
                            title={item.title}
                            archetype={item.archetype}
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="inline-block text-[10px] font-semibold tracking-wider text-saffron uppercase">
                                {getArchetypeLabel(item.archetype)}
                              </span>
                              <Link
                                href={href}
                                onClick={closeDrawer}
                                className="block truncate text-sm font-semibold text-ink hover:text-saffron"
                              >
                                {item.title}
                              </Link>
                              <p className="truncate text-xs text-ink-muted">{item.variantName}</p>
                            </div>

                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => void updateQuantity(item.id, 0)}
                              aria-label={`Remove ${item.title}`}
                              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            {/* Quantity stepper */}
                            <div className="inline-flex items-center rounded-lg border border-sand-border bg-canvas">
                              <button
                                type="button"
                                disabled={loading}
                                onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                                aria-label={`Decrease quantity of ${item.title}`}
                                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-ink-muted transition-colors hover:text-ink disabled:opacity-50"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-7 text-center text-xs font-semibold text-ink">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={loading || item.quantity >= 20}
                                onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                                aria-label={`Increase quantity of ${item.title}`}
                                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-ink-muted transition-colors hover:text-ink disabled:opacity-50"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-right">
                              <p className="text-sm font-bold text-ink">
                                {item.lineDisplayFormatted}
                              </p>
                              {item.quantity > 1 && (
                                <p className="text-[11px] text-ink-muted">
                                  {item.unitDisplayFormatted} each
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Physical shipping notice */}
              {cart?.requiresShipping && (
                <div className="flex items-start gap-2.5 rounded-xl border border-teal-trust/20 bg-teal-soft/70 p-3 text-xs text-teal-trust">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Includes physical sacred essentials. Delivery address &amp; courier shipping
                    will be confirmed at checkout.
                  </p>
                </div>
              )}

              {/* Coupon box */}
              <div className="rounded-xl border border-sand-border bg-surface p-3.5">
                {cart?.coupon ? (
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="trust">
                          <Tag className="h-3 w-3" />
                          {cart.coupon.code}
                        </Badge>
                        <span className="text-xs font-semibold text-teal-trust">
                          −{cart.coupon.discountFormatted} saved
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">{cart.coupon.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleRemoveCoupon()}
                      aria-label="Remove applied coupon"
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-sand hover:text-ink disabled:opacity-50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-2">
                    <label
                      htmlFor="cart-drawer-coupon"
                      className="flex items-center gap-1.5 text-xs font-semibold text-ink"
                    >
                      <Tag className="h-3.5 w-3.5 text-saffron" />
                      Have a blessing or promo code?
                    </label>
                    <div className="flex gap-2">
                      <Input
                        id="cart-drawer-coupon"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value.toUpperCase());
                          if (couponError) setCouponError(null);
                        }}
                        placeholder="Enter code (e.g. SHUBH10)"
                        className="h-9 text-xs uppercase"
                        disabled={loading || couponSubmitting}
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        size="sm"
                        disabled={loading || couponSubmitting || !couponInput.trim()}
                      >
                        {couponSubmitting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Apply"
                        )}
                      </Button>
                    </div>
                    {couponError ? (
                      <p className="text-xs font-medium text-red-600">{couponError}</p>
                    ) : (
                      <p className="text-[11px] text-ink-muted">
                        Tip: Try <span className="font-semibold text-saffron">SHUBH10</span> for 10%
                        off orders ₹1,000+.
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer totals & actions */}
        {items.length > 0 && cart && (
          <div className="border-t border-sand-border bg-surface px-5 py-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-ink-muted">
                <dt>Subtotal</dt>
                <dd className="font-medium text-ink">{cart.subtotalFormatted}</dd>
              </div>
              {cart.discountMinor > 0 && (
                <div className="flex items-center justify-between text-teal-trust">
                  <dt>Discount ({cart.coupon?.code})</dt>
                  <dd className="font-semibold">−{cart.discountFormatted}</dd>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-sand-border pt-2 text-base font-bold text-ink">
                <dt>Estimated Total</dt>
                <dd>{cart.estimatedTotalFormatted}</dd>
              </div>
            </dl>
            <p className="mt-1 text-[11px] text-ink-muted">
              Applicable GST &amp; shipping calculated at checkout.
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/cart"
                onClick={closeDrawer}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}
              >
                View Full Cart
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
