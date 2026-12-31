import * as React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { CatalogSidebar } from "@/components/catalog/catalog-sidebar";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { buttonVariants } from "@/components/ui/button";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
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
  heroImageUrl?: string;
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
  heroImageUrl = PAGE_HERO_IMAGES.pujas,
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
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={heroImageUrl}
        imageAlt={heading}
        eyebrow={eyebrow}
        eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
        secondaryBadge={`${total} ${total === 1 ? "Offering" : "Offerings"} · ${currency}`}
        title={heading}
        description={subheading}
        className="mb-6"
      />

      {/* My Vidhividhan-inspired 3-col sticky sidebar + 9-col content grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24">
            <React.Suspense
              fallback={
                <div className="h-80 animate-pulse rounded-2xl border border-sand-border bg-surface/60" />
              }
            >
              <CatalogSidebar
                basePath={basePath}
                categories={categories}
                goals={goals}
                deities={deities}
                activeCategory={activeCategory}
                activeGoal={activeGoal}
                activeDeity={activeDeity}
                activeSort={activeSort}
                activeQuery={activeQuery}
                totalCount={total}
              />
            </React.Suspense>
          </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-9">
          {/* Compact Search & Sort Bar on desktop; full filter pills on mobile */}
          <React.Suspense
            fallback={
              <div className="h-20 animate-pulse rounded-2xl border border-sand-border bg-surface/60" />
            }
          >
            <div className="lg:hidden">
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
                className="rounded-2xl"
              />
            </div>
            <div className="hidden lg:block">
              <CatalogFilters
                basePath={basePath}
                categories={[]}
                goals={[]}
                deities={[]}
                activeCategory={activeCategory}
                activeGoal={activeGoal}
                activeDeity={activeDeity}
                activeSort={activeSort}
                activeQuery={activeQuery}
                searchPlaceholder={searchPlaceholder}
                totalCount={total}
                className="rounded-2xl"
              />
            </div>
          </React.Suspense>

          {items.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <CatalogCard key={item.id} item={item} currency={currency} inrPerUsd={inrPerUsd} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-sand-border bg-surface p-10 text-center shadow-xs">
              <h2 className="font-serif text-xl font-bold text-ink">No matching offerings found</h2>
              <p className="mt-2 text-sm text-ink-muted">
                Try clearing one of your filters or searching with a broader term.
              </p>
              <div className="mt-5">
                <Link
                  href={basePath}
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  Reset Filters
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
