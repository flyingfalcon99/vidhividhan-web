"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Flame, Compass, Layers, RotateCcw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LIFE_GOAL_LABELS,
  type CatalogCategoryDto,
  type LifeGoal,
} from "@/modules/catalog/catalog.types";

export interface CatalogSidebarProps {
  basePath: string;
  categories?: CatalogCategoryDto[];
  goals?: readonly LifeGoal[];
  deities?: string[];
  activeCategory?: string;
  activeGoal?: LifeGoal;
  activeDeity?: string;
  activeQuery?: string;
  activeSort?: string;
  totalCount?: number;
}

/**
 * Desktop left navigation/filter sidebar mirroring My Vidhividhan's AccountSidebar.
 * Grouped uppercase headings, rounded-xl items, and saffron gradient active highlight.
 */
export function CatalogSidebar({
  basePath,
  categories = [],
  goals = [],
  deities = [],
  activeCategory,
  activeGoal,
  activeDeity,
  activeQuery,
  activeSort,
  totalCount,
}: CatalogSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const navigateWithUpdates = React.useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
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
      activeQuery?.trim() ||
      (activeSort && activeSort !== "featured")
  );

  const handleReset = () => {
    router.push(basePath, { scroll: false });
  };

  return (
    <aside
      aria-label="Browse Filters"
      className="flex flex-col rounded-2xl border border-sand-border bg-surface/95 p-4 shadow-xs"
    >
      <nav className="space-y-5">
        {/* Categories Group */}
        <div>
          <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
            CATEGORIES
          </p>
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => navigateWithUpdates({ category: null })}
                className={cn(
                  "group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all",
                  !activeCategory
                    ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                    : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Layers
                    className={cn(
                      "h-4 w-4 shrink-0",
                      !activeCategory ? "text-white" : "text-saffron/85 group-hover:text-saffron"
                    )}
                  />
                  <span className="truncate">All Offerings</span>
                </span>
                {typeof totalCount === "number" ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      !activeCategory ? "bg-white/20 text-white" : "bg-sand text-ink-muted"
                    )}
                  >
                    {totalCount}
                  </span>
                ) : null}
              </button>
            </li>
            {categories.map((cat) => {
              const active = activeCategory === cat.slug;
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigateWithUpdates({ category: active ? null : cat.slug })}
                    className={cn(
                      "group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all",
                      active
                        ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                        : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Flame
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-white" : "text-saffron/85 group-hover:text-saffron"
                        )}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    {typeof cat.itemCount === "number" ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                          active ? "bg-white/20 text-white" : "bg-sand text-ink-muted"
                        )}
                      >
                        {cat.itemCount}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Life Goals Group */}
        {goals.length > 0 ? (
          <div>
            <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
              LIFE INTENTIONS
            </p>
            <ul className="space-y-1">
              {goals.map((goal) => {
                const active = activeGoal === goal;
                return (
                  <li key={goal}>
                    <button
                      type="button"
                      onClick={() => navigateWithUpdates({ goal: active ? null : goal })}
                      className={cn(
                        "group flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all",
                        active
                          ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                          : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                      )}
                    >
                      <Compass
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-white" : "text-saffron/85 group-hover:text-saffron"
                        )}
                      />
                      <span className="truncate">{LIFE_GOAL_LABELS[goal]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {/* Deities Group */}
        {deities.length > 0 ? (
          <div>
            <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
              BY DEITY
            </p>
            <ul className="space-y-1">
              {deities.map((deity) => {
                const active = activeDeity?.toLowerCase() === deity.toLowerCase();
                return (
                  <li key={deity}>
                    <button
                      type="button"
                      onClick={() => navigateWithUpdates({ deity: active ? null : deity })}
                      className={cn(
                        "group flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all",
                        active
                          ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                          : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                      )}
                    >
                      <Sparkles
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-white" : "text-saffron/85 group-hover:text-saffron"
                        )}
                      />
                      <span className="truncate">{deity}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </nav>

      {hasActiveFilters ? (
        <div className="mt-5 border-t border-sand-border/80 pt-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-saffron transition-colors hover:bg-saffron-soft/75"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>Reset All Filters</span>
          </button>
        </div>
      ) : null}
    </aside>
  );
}
