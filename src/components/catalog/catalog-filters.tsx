"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  LIFE_GOAL_LABELS,
  type CatalogCategoryDto,
  type CatalogSortOption,
  type LifeGoal,
} from "@/modules/catalog/catalog.types";

export interface CatalogFiltersProps {
  basePath: string;
  categories?: CatalogCategoryDto[];
  goals?: readonly LifeGoal[];
  deities?: string[];
  activeCategory?: string;
  activeGoal?: LifeGoal;
  activeDeity?: string;
  activeSort?: CatalogSortOption;
  activeQuery?: string;
  showSearch?: boolean;
  searchPlaceholder?: string;
  totalCount?: number;
  className?: string;
}

const SORT_OPTIONS: { value: CatalogSortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export function CatalogFilters({
  basePath,
  categories = [],
  goals = [],
  deities = [],
  activeCategory,
  activeGoal,
  activeDeity,
  activeSort = "featured",
  activeQuery = "",
  showSearch = true,
  searchPlaceholder = "Search by ritual, deity, or goal...",
  totalCount,
  className,
}: CatalogFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = React.useState(activeQuery);

  React.useEffect(() => {
    setSearchValue(activeQuery);
  }, [activeQuery]);

  const navigateWithUpdates = React.useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      // Reset pagination offset when filters change
      next.delete("offset");

      for (const [key, value] of Object.entries(updates)) {
        if (!value || (key === "sort" && value === "featured")) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }

      const qs = next.toString();
      router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [basePath, router, searchParams]
  );

  const hasActiveFilters = Boolean(
    activeCategory ||
    activeGoal ||
    activeDeity ||
    activeQuery.trim() ||
    (activeSort && activeSort !== "featured")
  );

  const handleClearAll = () => {
    setSearchValue("");
    const next = new URLSearchParams(searchParams.toString());
    next.delete("category");
    next.delete("goal");
    next.delete("deity");
    next.delete("sort");
    next.delete("q");
    next.delete("offset");
    const qs = next.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigateWithUpdates({ q: searchValue.trim() || null });
  };

  return (
    <section
      aria-label="Catalog filters"
      className={cn(
        "rounded-xl border border-sand-border bg-surface p-4 sm:p-5 shadow-xs",
        className
      )}
    >
      {/* Top row: Search + Sort + Result count / Clear */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {showSearch ? (
          <form onSubmit={handleSearchSubmit} className="relative flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label="Search catalog"
                className="pl-9 pr-8"
              />
              {searchValue ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchValue("");
                    if (activeQuery) {
                      navigateWithUpdates({ q: null });
                    }
                  }}
                  aria-label="Clear search query"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-ink-muted hover:bg-sand hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <Button type="submit" variant="outline" size="md" className="shrink-0">
              Search
            </Button>
          </form>
        ) : (
          <div className="flex items-center gap-2 text-sm font-medium text-ink-muted">
            <SlidersHorizontal className="h-4 w-4 text-saffron" />
            <span>
              {typeof totalCount === "number"
                ? `${totalCount} ${totalCount === 1 ? "offering" : "offerings"}`
                : "Filter offerings"}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          {showSearch && typeof totalCount === "number" ? (
            <span className="hidden text-xs font-medium text-ink-muted lg:inline">
              {totalCount} {totalCount === 1 ? "result" : "results"}
            </span>
          ) : null}

          <label className="relative inline-flex items-center">
            <ArrowUpDown
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <span className="sr-only">Sort offerings</span>
            <select
              value={activeSort}
              onChange={(e) => navigateWithUpdates({ sort: e.target.value })}
              className="h-10 appearance-none rounded-lg border border-sand-border bg-canvas py-2 pl-8 pr-8 text-xs font-semibold leading-5 text-ink transition-colors hover:border-saffron/50 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/30 cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
          </label>

          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="h-10 px-3 text-saffron hover:bg-saffron-soft/70 hover:text-saffron-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {/* Category pill filters */}
      {categories.length > 0 ? (
        <div className="mt-4 border-t border-sand pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Category
            </span>
            <button
              type="button"
              onClick={() => navigateWithUpdates({ category: null })}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                !activeCategory
                  ? "border-saffron bg-saffron text-white shadow-xs"
                  : "border-sand-border bg-canvas text-ink-muted hover:border-saffron/40 hover:text-ink"
              )}
            >
              All
            </button>
            {categories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigateWithUpdates({ category: isSelected ? null : cat.slug })}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    isSelected
                      ? "border-saffron bg-saffron text-white shadow-xs"
                      : "border-sand-border bg-canvas text-ink-muted hover:border-saffron/40 hover:text-ink"
                  )}
                >
                  {cat.name}
                  {typeof cat.itemCount === "number" ? (
                    <span className={cn("ml-1.5 opacity-75", isSelected ? "text-amber-100" : "")}>
                      {cat.itemCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Life-goal pill filters */}
      {goals.length > 0 ? (
        <div className="mt-3.5 border-t border-sand pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Life Goal
            </span>
            {goals.map((goal) => {
              const isSelected = activeGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => navigateWithUpdates({ goal: isSelected ? null : goal })}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    isSelected
                      ? "border-saffron bg-saffron-soft text-saffron ring-1 ring-saffron/30"
                      : "border-sand-border bg-surface text-ink-muted hover:border-saffron/40 hover:text-ink"
                  )}
                >
                  {LIFE_GOAL_LABELS[goal]}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Deity pill filters (or active deity chip) */}
      {deities.length > 0 || activeDeity ? (
        <div className="mt-3.5 border-t border-sand pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Deity
            </span>
            {deities.length > 0 ? (
              deities.map((deity) => {
                const isSelected = activeDeity?.toLowerCase() === deity.toLowerCase();
                return (
                  <button
                    key={deity}
                    type="button"
                    onClick={() => navigateWithUpdates({ deity: isSelected ? null : deity })}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "border-saffron bg-saffron-soft text-saffron ring-1 ring-saffron/30"
                        : "border-sand-border bg-surface text-ink-muted hover:border-saffron/40 hover:text-ink"
                    )}
                  >
                    {deity}
                  </button>
                );
              })
            ) : activeDeity ? (
              <button
                type="button"
                onClick={() => navigateWithUpdates({ deity: null })}
                className="inline-flex items-center gap-1.5 rounded-full border border-saffron bg-saffron-soft px-3 py-1 text-xs font-semibold text-saffron cursor-pointer"
              >
                <span>{activeDeity}</span>
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
