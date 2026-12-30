import * as React from "react";
import { Compass, Flame, Package, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { getArchetypeLabel, type CatalogArchetype } from "@/modules/catalog/catalog.types";

export interface CatalogArtworkProps {
  imageUrl?: string | null;
  title: string;
  archetype: CatalogArchetype;
  deity?: string | null;
  categoryName?: string | null;
  aspectRatio?: "card" | "hero" | "square";
  className?: string;
  children?: React.ReactNode;
}

const ASPECT_CLASSES: Record<NonNullable<CatalogArtworkProps["aspectRatio"]>, string> = {
  card: "aspect-[16/10]",
  hero: "aspect-[16/9] sm:aspect-[21/10]",
  square: "aspect-square",
};

const ARCHETYPE_THEMES: Record<
  CatalogArchetype,
  {
    gradient: string;
    orbPrimary: string;
    orbSecondary: string;
    emblemBg: string;
    emblemIconClass: string;
    pillClass: string;
  }
> = {
  PUJA_RITUAL: {
    gradient: "from-[#171a30] via-[#341f35] to-[#7c3512]",
    orbPrimary: "bg-saffron/35",
    orbSecondary: "bg-gold/25",
    emblemBg: "border-amber-300/30 bg-amber-400/15",
    emblemIconClass: "text-amber-200",
    pillClass: "border-amber-200/25 bg-black/25 text-amber-100",
  },
  CONSULTATION: {
    gradient: "from-[#121933] via-[#1f2954] to-[#573f16]",
    orbPrimary: "bg-gold/30",
    orbSecondary: "bg-indigo-400/20",
    emblemBg: "border-amber-200/30 bg-indigo-300/15",
    emblemIconClass: "text-amber-200",
    pillClass: "border-amber-200/25 bg-black/25 text-amber-100",
  },
  PHYSICAL_PRODUCT: {
    gradient: "from-[#271b16] via-[#4a3020] to-[#875529]",
    orbPrimary: "bg-amber-500/30",
    orbSecondary: "bg-saffron/25",
    emblemBg: "border-amber-200/30 bg-amber-200/15",
    emblemIconClass: "text-amber-100",
    pillClass: "border-amber-100/25 bg-black/25 text-amber-100",
  },
  ASTROLOGY_REPORT: {
    gradient: "from-[#2c1220] via-[#4c1d2e] to-[#8c4314]",
    orbPrimary: "bg-amber-400/30",
    orbSecondary: "bg-saffron/25",
    emblemBg: "border-amber-300/35 bg-amber-400/15",
    emblemIconClass: "text-amber-200",
    pillClass: "border-amber-200/25 bg-black/25 text-amber-100",
  },
};

export function CatalogArtwork({
  imageUrl,
  title,
  archetype,
  deity,
  categoryName,
  aspectRatio = "card",
  className,
  children,
}: CatalogArtworkProps) {
  const aspectClass = ASPECT_CLASSES[aspectRatio];
  const theme = ARCHETYPE_THEMES[archetype];
  const emblemLabel = deity || categoryName || getArchetypeLabel(archetype);

  return (
    <div
      className={cn("relative w-full overflow-hidden bg-ink select-none", aspectClass, className)}
    >
      {imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={title}
            loading={aspectRatio === "hero" ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
        </>
      ) : (
        <div
          className={cn(
            "relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br p-6 text-center",
            theme.gradient
          )}
        >
          {/* Sacred radial ambient glow */}
          <div
            className={cn(
              "pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full blur-3xl",
              theme.orbPrimary
            )}
          />
          <div
            className={cn(
              "pointer-events-none absolute -bottom-14 -left-10 h-40 w-40 rounded-full blur-3xl",
              theme.orbSecondary
            )}
          />

          {/* Subtle mandala ring accent */}
          <div className="pointer-events-none absolute h-36 w-36 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute h-52 w-52 rounded-full border border-white/5" />

          {/* Archetype emblem */}
          <div
            className={cn(
              "relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border backdrop-blur-xs shadow-sm transition-transform duration-300 group-hover:scale-105",
              theme.emblemBg
            )}
          >
            {archetype === "PUJA_RITUAL" ? (
              <Flame className={cn("h-7 w-7", theme.emblemIconClass)} />
            ) : archetype === "CONSULTATION" || archetype === "ASTROLOGY_REPORT" ? (
              <div className="relative flex items-center justify-center">
                <Compass className={cn("h-7 w-7", theme.emblemIconClass)} />
                <Sparkles className="absolute -top-2.5 -right-2.5 h-3.5 w-3.5 text-amber-300" />
              </div>
            ) : (
              <Package className={cn("h-7 w-7", theme.emblemIconClass)} />
            )}
          </div>

          <span
            className={cn(
              "relative z-10 mt-3.5 inline-flex max-w-[85%] items-center truncate rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide uppercase backdrop-blur-xs",
              theme.pillClass
            )}
          >
            {emblemLabel}
          </span>
        </div>
      )}

      {children}
    </div>
  );
}
