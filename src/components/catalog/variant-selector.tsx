"use client";

import * as React from "react";
import {
  CalendarCheck,
  Check,
  Clock,
  Loader2,
  PackageCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";
import { WishlistButton } from "@/components/cart/wishlist-button";
import { PriceDisplay } from "@/components/shared/price-display";
import { cn, type SupportedCurrency } from "@/lib/utils";
import type { CatalogArchetype, CatalogVariantDto } from "@/modules/catalog/catalog.types";

export interface VariantSelectorProps {
  variants: CatalogVariantDto[];
  archetype: CatalogArchetype;
  currency: SupportedCurrency;
  itemTitle: string;
  inrPerUsd?: number;
  className?: string;
}

function getCtaConfig(archetype: CatalogArchetype): {
  label: string;
  icon: "ritual" | "consultation" | "shop";
  heading: string;
} {
  switch (archetype) {
    case "PUJA_RITUAL":
      return {
        label: "Book Ritual",
        icon: "ritual",
        heading: "Select Sacred Package",
      };
    case "CONSULTATION":
      return {
        label: "Schedule Consultation",
        icon: "consultation",
        heading: "Select Consultation Tier",
      };
    case "PHYSICAL_PRODUCT":
      return {
        label: "Add to Sacred Cart",
        icon: "shop",
        heading: "Select Option",
      };
    case "ASTROLOGY_REPORT":
      return {
        label: "Order Astrology Report",
        icon: "consultation",
        heading: "Select Report Edition",
      };
  }
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} mins`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} ${hours === 1 ? "hour" : "hours"}` : `${hours}h ${rem}m`;
}

export function VariantSelector({
  variants,
  archetype,
  currency,
  itemTitle,
  inrPerUsd,
  className,
}: VariantSelectorProps) {
  const defaultVariant = React.useMemo(
    () => variants.find((v) => v.isDefault) ?? variants[0] ?? null,
    [variants]
  );

  const { addItem } = useCart();
  const [selectedId, setSelectedId] = React.useState<string | null>(defaultVariant?.id ?? null);
  const [adding, setAdding] = React.useState(false);
  const [cartFeedback, setCartFeedback] = React.useState<{
    type: "ok" | "error";
    message: string;
  } | null>(null);

  const selectedVariant = variants.find((v) => v.id === selectedId) ?? defaultVariant;

  const ctaConfig = getCtaConfig(archetype);

  if (!selectedVariant) {
    return null;
  }

  const isOutOfStock =
    archetype === "PHYSICAL_PRODUCT" &&
    selectedVariant.stockQty !== null &&
    selectedVariant.stockQty <= 0;

  const handleSelect = (variantId: string) => {
    setSelectedId(variantId);
    setCartFeedback(null);
  };

  const handleCtaClick = async () => {
    if (isOutOfStock || adding) return;
    setAdding(true);
    setCartFeedback(null);
    try {
      const result = await addItem({
        itemId: selectedVariant.itemId,
        variantId: selectedVariant.id,
        quantity: 1,
      });
      if (result.ok) {
        setCartFeedback({
          type: "ok",
          message: `Added "${selectedVariant.name}" for ${itemTitle} to your cart.`,
        });
      } else {
        setCartFeedback({
          type: "error",
          message: result.error ?? "Could not add item to cart. Please try again.",
        });
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-sand-border bg-surface p-5 sm:p-6 shadow-xs",
        className
      )}
    >
      {/* Live selected price header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-sand pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-saffron">
            {ctaConfig.heading}
          </p>
          <div className="mt-1.5">
            <PriceDisplay
              priceInrPaise={selectedVariant.priceInrPaise}
              priceUsdCents={selectedVariant.priceUsdCents}
              currency={currency}
              inrPerUsd={inrPerUsd}
              size="lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {selectedVariant.durationMinutes ? (
            <Badge variant="neutral">
              <Clock className="h-3.5 w-3.5 text-saffron" />
              {formatDuration(selectedVariant.durationMinutes)}
            </Badge>
          ) : null}

          {archetype === "PHYSICAL_PRODUCT" && selectedVariant.stockQty !== null ? (
            selectedVariant.stockQty > 0 ? (
              <Badge variant="trust">
                <PackageCheck className="h-3.5 w-3.5" />
                {selectedVariant.stockQty <= 10
                  ? `Only ${selectedVariant.stockQty} left`
                  : "In Stock"}
              </Badge>
            ) : (
              <Badge variant="neutral" className="text-red-700 border-red-200 bg-red-50">
                Out of Stock
              </Badge>
            )
          ) : null}
        </div>
      </div>

      {/* Package / Tier Radio Cards */}
      <div role="radiogroup" aria-label={`${itemTitle} options`} className="mt-4 space-y-3">
        {variants.map((variant) => {
          const isSelected = variant.id === selectedVariant.id;
          const variantOutOfStock =
            archetype === "PHYSICAL_PRODUCT" && variant.stockQty !== null && variant.stockQty <= 0;

          return (
            <button
              key={variant.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelect(variant.id)}
              className={cn(
                "w-full rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/40",
                isSelected
                  ? "border-saffron bg-saffron-soft/45 ring-2 ring-saffron/30 shadow-xs"
                  : "border-sand-border bg-canvas/50 hover:border-saffron/45 hover:bg-surface"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isSelected
                        ? "border-saffron bg-saffron text-white"
                        : "border-sand-border bg-surface"
                    )}
                    aria-hidden="true"
                  >
                    {isSelected ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{variant.name}</span>
                      {variant.isDefault ? (
                        <Badge variant="saffron" className="py-0 text-[10px]">
                          Recommended
                        </Badge>
                      ) : null}
                      {variantOutOfStock ? (
                        <Badge
                          variant="neutral"
                          className="py-0 text-[10px] text-red-700 border-red-200 bg-red-50"
                        >
                          Sold Out
                        </Badge>
                      ) : null}
                    </div>
                    {variant.description ? (
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        {variant.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <PriceDisplay
                  priceInrPaise={variant.priceInrPaise}
                  priceUsdCents={variant.priceUsdCents}
                  currency={currency}
                  inrPerUsd={inrPerUsd}
                  size="sm"
                  className="shrink-0"
                />
              </div>

              {/* Variant highlights & chips */}
              {variant.highlights.length > 0 || variant.durationMinutes ? (
                <div className="mt-3 pl-7">
                  {variant.highlights.length > 0 ? (
                    <ul className="space-y-1">
                      {variant.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-1.5 text-xs text-ink-muted"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-trust" />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Primary CTA */}
      <div className="mt-5 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={isOutOfStock || adding}
            onClick={() => void handleCtaClick()}
            className="flex-1"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : ctaConfig.icon === "ritual" ? (
              <Sparkles className="h-4 w-4" />
            ) : ctaConfig.icon === "consultation" ? (
              <CalendarCheck className="h-4 w-4" />
            ) : (
              <ShoppingBag className="h-4 w-4" />
            )}
            {isOutOfStock ? "Currently Out of Stock" : adding ? "Adding..." : ctaConfig.label}
          </Button>
          <WishlistButton itemId={selectedVariant.itemId} size="md" />
        </div>

        {cartFeedback ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "rounded-xl border px-4 py-3 text-xs leading-relaxed font-medium",
              cartFeedback.type === "ok"
                ? "border-teal-trust/25 bg-teal-soft text-teal-trust"
                : "border-red-200 bg-red-50 text-red-700"
            )}
          >
            {cartFeedback.message}
          </div>
        ) : null}
      </div>
    </div>
  );
}
