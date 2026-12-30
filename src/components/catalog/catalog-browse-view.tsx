import * as React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { buttonVariants } from "@/components/ui/button";
import type { SupportedCurrency } from "@/lib/utils";
import type {
  CatalogCategoryDto,
  CatalogItemSummary,
  CatalogSortOption,
  LifeGoal,
} from "@/modules/catalog/catalog.types";

export interface CatalogBrowseViewProps {
  eyebrow: string;
  heading: string;
  subheading: string;
  basePath: string;
  items: CatalogItemSummary[];
  total: number;
  currency: SupportedCurrency;
  inrPerUsd?: number;
  categories: CatalogCategoryDto[];
  goals: readonly LifeGoal[];
  deities: string[];
  activeCategory?: string;
  activeGoal?: LifeGoal;
  activeDeity?: string;
  activeSort?: CatalogSortOption;
  activeQuery?: string;
  searchPlaceholder?: string;
}

export function CatalogBrowseView({
  eyebrow,
  heading,
  subheading,
  basePath,
  items,
  total,
  currency,
  inrPerUsd,
  categories,
  goals,
  deities,
  activeCategory,
  activeGoal,
  activeDeity,
  activeSort,
  activeQuery,
  searchPlaceholder,
}: CatalogBrowseViewProps) {
  return (
    <div>
      <section className="border-b border-sand-border bg-gradient-to-br from-[#161b2e] via-[#242140] to-[#4a2511] text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-xs font-semibold text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            {eyebrow}
          </div>
          <h1 className="mt-4 max-w-3xl font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            {subheading}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <React.Suspense
          fallback={
            <div className="h-28 rounded-xl border border-sand-border bg-surface/60 animate-pulse" />
          }
        >
          <CatalogFilters
            basePath={basePath}
            categories={categories}
            goals={goals}
            deities={deities}
            activeCategory={activeCategory}
            activeGoal={activeGoal}
            activeDeity={activeDeity}
            activeSort={activeSort}
            activeQuery={activeQuery}
            searchPlaceholder={searchPlaceholder}
            totalCount={total}
          />
        </React.Suspense>

        {items.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <CatalogCard key={item.id} item={item} currency={currency} inrPerUsd={inrPerUsd} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-sand-border bg-surface p-10 text-center">
            <h2 className="font-serif text-xl font-bold text-ink">No matching offerings found</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Try clearing one of your filters or searching with a broader term.
            </p>
            <div className="mt-5">
              <Link href={basePath} className={buttonVariants({ variant: "primary", size: "sm" })}>
                Reset Filters
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
