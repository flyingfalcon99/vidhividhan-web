import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listCatalogItems } from "@/modules/catalog/catalog.service";
import type { CatalogArchetype, CatalogSortOption } from "@/modules/catalog/catalog.types";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const metadata: Metadata = {
  title: "Search Pujas, Consultations & Pooja Samagri",
  description:
    "Search Vidhividhan's complete catalog of Vedic pujas, homams, astrology & Vastu consultations, and authentic pooja samagri.",
};

const ARCHETYPE_TABS: Array<{ value: CatalogArchetype | "ALL"; label: string }> = [
  { value: "ALL", label: "All Offerings" },
  { value: "PUJA_RITUAL", label: "Online Poojas" },
  { value: "CONSULTATION", label: "Consultations" },
  { value: "PHYSICAL_PRODUCT", label: "Samagri Shop" },
];

interface PageProps {
  searchParams: Promise<{
    q?: string;
    archetype?: string;
    sort?: string;
  }>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const [params, currency, fx] = await Promise.all([
    searchParams,
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  const activeArchetype =
    params.archetype === "PUJA_RITUAL" ||
    params.archetype === "CONSULTATION" ||
    params.archetype === "PHYSICAL_PRODUCT"
      ? params.archetype
      : undefined;

  const { items, total, query } = await listCatalogItems({
    archetype: activeArchetype,
    q: params.q,
    sort: (params.sort as CatalogSortOption | undefined) ?? "featured",
    limit: 30,
  });

  function buildTabHref(tabValue: CatalogArchetype | "ALL") {
    const sp = new URLSearchParams();
    if (query.q) sp.set("q", query.q);
    if (tabValue !== "ALL") sp.set("archetype", tabValue);
    const qs = sp.toString();
    return qs ? `/search?${qs}` : "/search";
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-saffron">
          Unified Catalog Search
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Find a Ritual, Consultation, or Sacred Item
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Powered by PostgreSQL full-text search across Pujas, Homams, Astrology, Vastu, and Pooja
          Samagri.
        </p>
      </div>

      <form action="/search" method="GET" className="mt-6 flex max-w-2xl gap-2.5">
        {activeArchetype ? <input type="hidden" name="archetype" value={activeArchetype} /> : null}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            name="q"
            defaultValue={query.q ?? ""}
            placeholder="Try 'Mahalakshmi', 'Shani', 'Kundali', 'Vastu', or 'Rudraksha'..."
            className="h-11 pl-10"
          />
        </div>
        <Button type="submit" size="md" className="h-11 px-5">
          Search
        </Button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-sand-border pb-4">
        <div className="flex flex-wrap gap-2">
          {ARCHETYPE_TABS.map((tab) => {
            const isActive =
              (tab.value === "ALL" && !activeArchetype) || tab.value === activeArchetype;
            return (
              <Link
                key={tab.value}
                href={buildTabHref(tab.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-ink text-white"
                    : "border border-sand-border bg-surface text-ink-muted hover:border-saffron hover:text-saffron"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <p className="text-xs font-medium text-ink-muted">
          Showing <strong className="text-ink">{total}</strong>{" "}
          {total === 1 ? "offering" : "offerings"}
          {query.q ? (
            <>
              {" "}
              for <strong className="text-ink">&ldquo;{query.q}&rdquo;</strong>
            </>
          ) : null}
        </p>
      </div>

      {items.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <CatalogCard key={item.id} item={item} currency={currency} inrPerUsd={fx.inrPerUsd} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-sand-border bg-surface p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-ink">No results found</h2>
          <p className="mt-2 text-sm text-ink-muted">
            We couldn&apos;t find an offering matching your search. Try searching by deity, ritual
            type, or browse all offerings.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/search" className={buttonVariants({ variant: "primary", size: "sm" })}>
              View All Offerings
            </Link>
            <Link href="/pujas" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Browse Online Poojas
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
