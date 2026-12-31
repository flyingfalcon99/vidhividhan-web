import * as React from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface PageHeroBannerProps {
  /** R2 / public editorial photography URL shown on the right with parchment fade */
  imageUrl: string;
  imageAlt?: string;
  imagePosition?: "right" | "center";
  eyebrow: string;
  eyebrowIcon?: React.ReactNode;
  secondaryBadge?: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  rightSlot?: React.ReactNode;
  footer?: React.ReactNode;
  /** Larger vertical rhythm for primary landing hero */
  size?: "default" | "hero";
  className?: string;
}

/**
 * Unified Warm Temple editorial header banner modeled after My Vidhividhan (/account).
 * Replaces dark flat gradients with airy parchment framing and devotional imagery.
 */
export function PageHeroBanner({
  imageUrl,
  imageAlt = "",
  imagePosition = "right",
  eyebrow,
  eyebrowIcon,
  secondaryBadge,
  title,
  description,
  actions,
  rightSlot,
  footer,
  size = "default",
  className,
}: PageHeroBannerProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl border border-sand-border bg-surface shadow-xs",
        className
      )}
    >
      {/* Background Devotional Imagery + Seamless Parchment Fade */}
      <div className="pointer-events-none absolute inset-0">
        <Image
          src={imageUrl}
          alt={imageAlt}
          fill
          sizes="(max-width: 1280px) 100vw, 1280px"
          className={cn(
            "object-cover opacity-90",
            imagePosition === "right" ? "object-right" : "object-center"
          )}
          priority
        />
        {/* Desktop parchment gradient: full legibility on left, clear visual showcase on right */}
        <div
          className="absolute inset-0 hidden sm:block"
          style={{
            background:
              "linear-gradient(90deg, rgba(253,248,240,0.97) 0%, rgba(253,248,240,0.93) 48%, rgba(253,248,240,0.36) 76%, rgba(253,248,240,0.08) 100%)",
          }}
        />
        {/* Mobile parchment gradient: warm top-to-bottom veil so headlines stay crisp */}
        <div
          className="absolute inset-0 sm:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(253,248,240,0.96) 0%, rgba(253,248,240,0.90) 65%, rgba(253,248,240,0.68) 100%)",
          }}
        />
      </div>

      {/* Foreground Editorial Content */}
      <div
        className={cn(
          "relative z-10 px-5 sm:px-8",
          size === "hero" ? "py-8 sm:py-12 lg:py-14" : "py-6 sm:py-8 lg:py-9"
        )}
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className={cn(size === "hero" ? "max-w-2xl" : "max-w-2xl")}>
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <Badge variant="saffron" className="gap-1.5">
                {eyebrowIcon}
                <span>{eyebrow}</span>
              </Badge>
              {secondaryBadge ? <Badge variant="trust">{secondaryBadge}</Badge> : null}
            </div>

            <h1
              className={cn(
                "font-serif font-bold tracking-tight text-ink",
                size === "hero"
                  ? "text-3xl leading-tight sm:text-4xl lg:text-5xl"
                  : "text-2xl leading-tight sm:text-3xl lg:text-4xl"
              )}
            >
              {title}
            </h1>

            {description ? (
              <p
                className={cn(
                  "mt-3 max-w-xl leading-relaxed text-ink-muted",
                  size === "hero" ? "text-sm sm:text-base" : "text-sm"
                )}
              >
                {description}
              </p>
            ) : null}

            {actions ? <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div> : null}
          </div>

          {rightSlot ? <div className="shrink-0 lg:max-w-md">{rightSlot}</div> : null}
        </div>

        {footer ? (
          <div className="mt-6 border-t border-sand-border/80 pt-5 sm:mt-8">{footer}</div>
        ) : null}
      </div>
    </section>
  );
}
