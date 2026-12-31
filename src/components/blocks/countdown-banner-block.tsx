"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Sparkles, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-saffron/30 bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] p-7 text-white shadow-lg sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <Badge variant="saffron" className="border-gold/40 bg-gold/15 text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              {data.eyebrow}
            </Badge>
            <h2 className="mt-3 font-serif text-3xl font-bold text-white sm:text-4xl">
              {data.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-amber-50/85">{data.subheading}</p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={data.ctaHref}
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                {data.ctaLabel}
              </Link>
              {data.promoCode ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/35 bg-white/10 px-3 py-2 font-mono text-xs font-semibold text-amber-200">
                  <Tag className="h-3.5 w-3.5" />
                  Code: {data.promoCode}
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-xs">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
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
                <div key={unit.label} className="rounded-xl bg-white/10 px-3 py-2">
                  <div className="font-mono text-xl font-bold tabular-nums text-white">
                    {String(unit.value).padStart(2, "0")}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-amber-200/80">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
