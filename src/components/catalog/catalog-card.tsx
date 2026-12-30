import Link from "next/link";
import { ArrowRight, Clock, Globe, MapPin, Star, Truck, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PriceDisplay } from "@/components/shared/price-display";
import { CatalogArtwork } from "@/components/catalog/catalog-artwork";
import { WishlistButton } from "@/components/cart/wishlist-button";
import { cn, type SupportedCurrency } from "@/lib/utils";
import {
  formatRating,
  getArchetypeLabel,
  getCatalogItemHref,
  LIFE_GOAL_LABELS,
  type CatalogItemSummary,
} from "@/modules/catalog/catalog.types";

export interface CatalogCardProps {
  item: CatalogItemSummary;
  currency: SupportedCurrency;
  inrPerUsd?: number;
  className?: string;
}

function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} hr` : `${hours}h ${rem}m`;
}

function getMetadataChip(item: CatalogItemSummary): {
  icon: "clock" | "video" | "globe" | "truck" | "pin";
  label: string;
} | null {
  const meta = item.archetypeMeta;

  if (item.archetype === "PUJA_RITUAL") {
    if (meta.durationMinutes) {
      return { icon: "clock", label: formatDurationMinutes(meta.durationMinutes) };
    }
    if (meta.livestreamAvailable) {
      return { icon: "video", label: "Live Stream" };
    }
    if (meta.templeLocation) {
      return { icon: "pin", label: meta.templeLocation };
    }
    return null;
  }

  if (item.archetype === "CONSULTATION") {
    const modeLabels: Record<string, string> = {
      video: "Video Call",
      phone: "Phone Call",
      in_person: "In-Person",
      hybrid: "Video / Phone",
    };
    const modeLabel = meta.consultationMode ? modeLabels[meta.consultationMode] : undefined;
    if (modeLabel) {
      return { icon: "video", label: modeLabel };
    }
    if (meta.durationMinutes) {
      return { icon: "clock", label: formatDurationMinutes(meta.durationMinutes) };
    }
    return null;
  }

  // PHYSICAL_PRODUCT
  if (meta.shipsInternationally) {
    return { icon: "globe", label: "Ships Worldwide" };
  }
  if (meta.dispatchDays) {
    return {
      icon: "truck",
      label: `Dispatches in ${meta.dispatchDays}d`,
    };
  }
  if (meta.origin) {
    return { icon: "pin", label: meta.origin };
  }
  return null;
}

export function CatalogCard({ item, currency, inrPerUsd, className }: CatalogCardProps) {
  const href = getCatalogItemHref(item.archetype, item.slug);
  const metaChip = getMetadataChip(item);
  const lifeGoalLabel = item.lifeGoal ? LIFE_GOAL_LABELS[item.lifeGoal] : null;

  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border border-sand-border bg-surface shadow-xs transition-all duration-200 hover:border-saffron/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/40",
        className
      )}
    >
      <CatalogArtwork
        imageUrl={item.primaryImageUrl}
        title={item.title}
        archetype={item.archetype}
        deity={item.deity}
        categoryName={item.categoryName}
        aspectRatio="card"
      >
        {item.featured ? (
          <div className="absolute top-3 left-3 z-10">
            <Badge
              variant="dark"
              className="border border-amber-300/30 bg-ink/80 text-amber-200 backdrop-blur-xs"
            >
              Featured
            </Badge>
          </div>
        ) : null}
        <div className="absolute top-3 right-3 z-10">
          <WishlistButton itemId={item.id} size="sm" />
        </div>
      </CatalogArtwork>

      <div className="flex flex-1 flex-col p-5">
        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="saffron">{getArchetypeLabel(item.archetype)}</Badge>
          {lifeGoalLabel ? <Badge variant="neutral">{lifeGoalLabel}</Badge> : null}
        </div>

        {/* Title */}
        <h3 className="mt-3 font-serif text-lg font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-saffron">
          {item.title}
        </h3>

        {/* 2-line description */}
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {item.shortDescription}
        </p>

        {/* Rating + Key Metadata Chip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden="true" />
            <span>{formatRating(item.ratingAvgX100)}</span>
            {item.reviewCount > 0 ? (
              <span className="font-normal text-ink-muted">({item.reviewCount})</span>
            ) : null}
          </span>

          {metaChip ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
              {metaChip.icon === "clock" ? <Clock className="h-3 w-3 text-saffron" /> : null}
              {metaChip.icon === "video" ? <Video className="h-3 w-3 text-saffron" /> : null}
              {metaChip.icon === "globe" ? <Globe className="h-3 w-3 text-teal-trust" /> : null}
              {metaChip.icon === "truck" ? <Truck className="h-3 w-3 text-teal-trust" /> : null}
              {metaChip.icon === "pin" ? <MapPin className="h-3 w-3 text-saffron" /> : null}
              <span className="truncate max-w-[140px]">{metaChip.label}</span>
            </span>
          ) : null}
        </div>

        {/* Footer: Price & CTA */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-sand pt-4">
            <PriceDisplay
              priceInrPaise={item.basePriceInrPaise}
              priceUsdCents={item.basePriceUsdCents}
              currency={currency}
              inrPerUsd={inrPerUsd}
              prefix="From"
              size="sm"
            />
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-saffron transition-colors group-hover:text-saffron-hover">
              View Details
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
