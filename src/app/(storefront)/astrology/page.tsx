import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, FileText, Flame, Sparkles, Sun, Users } from "lucide-react";
import { AstrologyPreviewStudio } from "@/components/astrology/astrology-preview-studio";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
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
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.astrology}
        imageAlt="Vedic Janam Kundli astrology chart and sacred desk"
        eyebrow="Jyotish Shastra · Lahiri Ayanamsa"
        eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
        secondaryBadge="D1 · D9 · D10 Charts"
        title="Vedic Astrology Charts, Personalized Reports & Consultations"
        description="Preview your Rashi (D1), Navamsha (D9), and Dashamsha (D10) charts immediately, order a detailed downloadable PDF report, or schedule a live Jyotish consultation."
        className="mb-6"
        actions={
          <>
            <a href="#preview-studio" className={buttonVariants({ variant: "primary", size: "md" })}>
              Try Free Chart Preview
            </a>
            <Link
              href="/consultations?goal=astrology"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Book Live Astrologer <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* My Vidhividhan-inspired 3-col sticky sidebar + 9-col content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <aside
          aria-label="Astrology Navigation"
          className="hidden lg:col-span-3 lg:block"
        >
          <div className="sticky top-24 rounded-2xl border border-sand-border bg-surface/95 p-4 shadow-xs">
            <nav className="space-y-5">
              <div>
                <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
                  JYOTISH SECTIONS
                </p>
                <ul className="space-y-1">
                  <li>
                    <a
                      href="#reports"
                      className="flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#d65a18] to-saffron px-3 py-2 text-sm font-medium text-white shadow-xs"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      <span>Commercial PDF Reports</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#preview-studio"
                      className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <Sun className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                      <span>Free Kundli Preview</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="#panchang-roadmap"
                      className="group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <span className="flex items-center gap-2.5">
                        <CalendarClock className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                        <span>Daily Panchang</span>
                      </span>
                      <span className="rounded-full border border-gold/30 bg-saffron-soft px-2 py-0.5 text-[10px] font-bold tracking-wide text-saffron uppercase">
                        Soon
                      </span>
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
                  RELATED SERVICES
                </p>
                <ul className="space-y-1">
                  <li>
                    <Link
                      href="/consultations?goal=astrology"
                      className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <Users className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                      <span>1-on-1 Astrologer Call</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/pujas?goal=dosh-nivaran"
                      className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <Flame className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                      <span>Dosh Nivaran Pujas</span>
                    </Link>
                  </li>
                </ul>
              </div>
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-10 lg:col-span-9">
          {/* Commercial Astrology Reports */}
          <section id="reports" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-saffron">
                  Commercial Digital Reports
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink sm:text-3xl">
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

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {reportsResult.items.map((item) => (
                <CatalogCard
                  key={item.id}
                  item={item}
                  currency={currency}
                  inrPerUsd={fx.inrPerUsd}
                />
              ))}
            </div>
          </section>

          {/* Interactive Chart Preview Studio */}
          <section id="preview-studio" className="scroll-mt-24">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-widest text-saffron">
                Interactive Sandbox Preview
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink sm:text-3xl">
                Generate Your Free D1 / D9 / D10 Kundli Preview
              </h2>
            </div>
            <AstrologyPreviewStudio />
          </section>

          {/* Explicit Coming Soon Discipline: Full Daily Panchang */}
          <Card
            id="panchang-roadmap"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-saffron/25 bg-saffron-soft/45 p-6"
          >
            <div className="max-w-xl">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-saffron" />
                <Badge variant="saffron">Coming Soon</Badge>
              </div>
              <h3 className="mt-2 font-serif text-xl font-bold text-ink">
                Full Daily Vedic Panchang &amp; Muhurat Explorer
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                City-specific Tithi, Nakshatra, Rahu Kaal, Choghadiya, and festival Panchang tools
                are currently in final verification and will launch shortly.
              </p>
            </div>
            <Link href="/pujas" className={buttonVariants({ variant: "outline", size: "md" })}>
              Explore Auspicious Pujas
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
