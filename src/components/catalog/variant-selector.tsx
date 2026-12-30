"use client";

import * as React from "react";
import { CalendarCheck, Check, Clock, PackageCheck, ShoppingBag, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

  const [selectedId, setSelectedId] = React.useState<string | null>(defaultVariant?.id ?? null);
  const [confirmedTier, setConfirmedTier] = React.useState<string | null>(null);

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
    setConfirmedTier(null);
  };

  const handleCtaClick = () => {
    if (isOutOfStock) return;
    setConfirmedTier(selectedVariant.name);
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
      <div className="mt-5">
        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={isOutOfStock}
          onClick={handleCtaClick}
          className="w-full"
        >
          {ctaConfig.icon === "ritual" ? <Sparkles className="h-4 w-4" /> : null}
          {ctaConfig.icon === "consultation" ? <CalendarCheck className="h-4 w-4" /> : null}
          {ctaConfig.icon === "shop" ? <ShoppingBag className="h-4 w-4" /> : null}
          {isOutOfStock ? "Currently Out of Stock" : ctaConfig.label}
        </Button>

        {/* Friendly Phase-2 preview confirmation note */}
        {confirmedTier ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-3.5 rounded-xl border border-teal-trust/25 bg-teal-soft px-4 py-3 text-xs leading-relaxed text-teal-trust"
          >
            <p className="font-semibold">
              Selected {confirmedTier} — Checkout &amp; Sankalp intake opens in Phase 2
            </p>
            <p className="mt-1 text-teal-trust/85">
              Your selection for <span className="font-medium">{itemTitle}</span> is ready. Razorpay
              / Stripe checkout, Sankalp gotra details, and slot scheduling arrive in the upcoming
              Phase 2 release.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
