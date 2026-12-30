import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, Sparkles } from "lucide-react";
import { AstrologyPreviewStudio } from "@/components/astrology/astrology-preview-studio";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listCatalogItems } from "@/modules/catalog/catalog.service";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vedic Astrology, Janam Kundli & Commercial Reports",
  description:
    "Explore interactive D1/D9/D10 Vedic birth charts, order commercial Prokerala-backed PDF reports, or book 1-on-1 Jyotish consultations.",
};

export default async function AstrologyLandingPage() {
  const [reportsResult, currency, fx] = await Promise.all([
    listCatalogItems({ archetype: "ASTROLOGY_REPORT", sort: "featured", limit: 12, offset: 0 }),
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-sand-border bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] px-6 py-12 text-white sm:px-10">
        <Badge variant="saffron" className="mb-4 border-gold/40 bg-gold/15 text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          Jyotish Shastra · Lahiri Ayanamsa
        </Badge>
        <h1 className="max-w-3xl font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl">
          Vedic Astrology Charts, Personalized Reports &amp; Consultations
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-50/85 sm:text-base">
          Preview your Rashi (D1), Navamsha (D9), and Dashamsha (D10) charts immediately, order a
          detailed downloadable PDF report, or schedule a live Jyotish consultation.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#preview-studio" className={buttonVariants({ variant: "primary", size: "md" })}>
            Try Free Chart Preview
          </a>
          <Link
            href="/consultations?goal=astrology"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            Book Live Astrologer <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Commercial Astrology Reports */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-saffron">
              Commercial Digital Reports
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-ink">
              Personalized Vedic Astrology PDF Reports
            </h2>
          </div>
          <Link
            href="/consultations"
            className="inline-flex items-center gap-1 text-sm font-semibold text-saffron hover:underline"
          >
            Need a live 1-on-1 reading? <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reportsResult.items.map((item) => (
            <CatalogCard key={item.id} item={item} currency={currency} inrPerUsd={fx.inrPerUsd} />
          ))}
        </div>
      </section>

      {/* Interactive Chart Preview Studio */}
      <section id="preview-studio" className="scroll-mt-24">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-saffron">
            Interactive Sandbox Preview
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-ink">
            Generate Your Free D1 / D9 / D10 Kundli Preview
          </h2>
        </div>
        <AstrologyPreviewStudio />
      </section>

      {/* Explicit Coming Soon Discipline: Full Daily Panchang */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-saffron/25 bg-saffron-soft/45 p-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-saffron" />
            <Badge variant="saffron">Coming Soon</Badge>
          </div>
          <h3 className="mt-2 font-serif text-xl font-bold text-ink">
            Full Daily Vedic Panchang &amp; Muhurat Explorer
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            City-specific Tithi, Nakshatra, Rahu Kaal, Choghadiya, and festival Panchang tools are
            currently in final verification and will launch shortly.
          </p>
        </div>
        <Link href="/pujas" className={buttonVariants({ variant: "outline", size: "md" })}>
          Explore Auspicious Pujas
        </Link>
      </Card>
    </div>
  );
}
