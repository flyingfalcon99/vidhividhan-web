import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { HeroBlockData } from "@/modules/cms/cms.types";

export function HeroBlock({ data }: { data: HeroBlockData }) {
  return (
    <section className="relative overflow-hidden border-b border-sand-border bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-gold/25 blur-3xl" />
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <Badge variant="saffron" className="mb-6 border-gold/40 bg-gold/15 text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          {data.eyebrow}
        </Badge>

        <h1 className="max-w-3xl font-serif text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
          {data.heading}
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-amber-50/85 sm:text-lg">
          {data.subheading}
        </p>

        <div className="mt-8 flex flex-wrap gap-3.5">
          <Link
            href={data.primaryCta.href}
            className={buttonVariants({ variant: "primary", size: "lg" })}
          >
            {data.primaryCta.label}
          </Link>
          <Link
            href={data.secondaryCta.href}
            className="inline-flex h-12 items-center justify-center rounded-lg border border-white/25 bg-white/10 px-6 text-base font-semibold text-white transition-colors hover:bg-white/20"
          >
            {data.secondaryCta.label}
          </Link>
        </div>

        <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-sm text-amber-100/90">
          {data.highlights.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-amber-400 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
