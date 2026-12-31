import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BlockRenderer } from "@/components/blocks/block-renderer";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { getFeaturedOfferings } from "@/modules/catalog/catalog.service";
import { getHomePageContent } from "@/modules/cms/cms.service";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getHomePageContent();
  return {
    title: page.metaTitle,
    description: page.metaDescription,
  };
}

export default async function HomePage() {
  const [page, featured, currency, fx] = await Promise.all([
    getHomePageContent(),
    getFeaturedOfferings(6),
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  const faqBlocks = page.blocks.filter((b) => b.type === "faq");
  const primaryBlocks = page.blocks.filter((b) => b.type !== "faq");

  return (
    <>
      <BlockRenderer blocks={primaryBlocks} />

      {featured.length > 0 ? (
        <section className="border-t border-sand-border bg-surface/60">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-widest text-saffron">
                  Featured Offerings
                </p>
                <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-ink">
                  Most Booked Pujas, Consultations &amp; Sacred Kits
                </h2>
                <p className="mt-2 text-base text-ink-muted">
                  Live catalog offerings priced transparently in {currency} with personalized
                  Sankalp and verified Vedic acharyas.
                </p>
              </div>
              <Link
                href="/search"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron hover:text-saffron-hover"
              >
                Explore full catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((item) => (
                <CatalogCard
                  key={item.id}
                  item={item}
                  currency={currency}
                  inrPerUsd={fx.inrPerUsd}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <BlockRenderer blocks={faqBlocks} />
    </>
  );
}
