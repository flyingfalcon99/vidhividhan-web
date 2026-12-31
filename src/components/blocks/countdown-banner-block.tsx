"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Sparkles, Tag } from "lucide-react";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { buttonVariants } from "@/components/ui/button";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import type { CountdownBannerBlockData } from "@/modules/cms/cms.types";

function computeRemaining(endsAtIso: string) {
  const diff = Math.max(0, new Date(endsAtIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { diff, days, hours, minutes, seconds };
}

export function CountdownBannerBlock({ data }: { data: CountdownBannerBlockData }) {
  const [remaining, setRemaining] = React.useState(() => computeRemaining(data.endsAtIso));

  React.useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(computeRemaining(data.endsAtIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [data.endsAtIso]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.festivals}
        imageAlt={data.heading}
        eyebrow={data.eyebrow}
        eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
        secondaryBadge={data.promoCode ? `Code: ${data.promoCode}` : undefined}
        title={data.heading}
        description={data.subheading}
        actions={
          <>
            <Link
              href={data.ctaHref}
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              {data.ctaLabel}
            </Link>
            {data.promoCode ? (
              <span className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-saffron/30 bg-saffron-soft px-3.5 font-mono text-xs font-semibold text-saffron">
                <Tag className="h-3.5 w-3.5" />
                Code: {data.promoCode}
              </span>
            ) : null}
          </>
        }
        rightSlot={
          <div className="rounded-2xl border border-sand-border bg-surface/95 p-4 shadow-sm backdrop-blur-xs">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-saffron">
              <Clock className="h-3.5 w-3.5" />
              {remaining.diff > 0 ? "Sankalp Registration Closes In" : "Campaign Concluded"}
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              {[
                { label: "Days", value: remaining.days },
                { label: "Hrs", value: remaining.hours },
                { label: "Min", value: remaining.minutes },
                { label: "Sec", value: remaining.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl border border-sand-border bg-canvas px-3 py-2"
                >
                  <div className="font-mono text-xl font-bold tabular-nums text-ink">
                    {String(unit.value).padStart(2, "0")}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        }
      />
    </div>
  );
}
