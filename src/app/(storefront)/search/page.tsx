import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Layers, Search, ShoppingBag, Users } from "lucide-react";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";
import { listCatalogItems } from "@/modules/catalog/catalog.service";
import type { CatalogArchetype, CatalogSortOption } from "@/modules/catalog/catalog.types";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const metadata: Metadata = {
  title: "Search Pujas, Consultations & Pooja Samagri",
  description:
    "Search Vidhividhan's complete catalog of Vedic pujas, homams, astrology & Vastu consultations, and authentic pooja samagri.",
};

const ARCHETYPE_TABS: Array<{
  value: CatalogArchetype | "ALL";
  label: string;
  icon: "layers" | "flame" | "users" | "bag";
}> = [
  { value: "ALL", label: "All Offerings", icon: "layers" },
  { value: "PUJA_RITUAL", label: "Online Poojas", icon: "flame" },
  { value: "CONSULTATION", label: "Consultations", icon: "users" },
  { value: "PHYSICAL_PRODUCT", label: "Samagri Shop", icon: "bag" },
];

interface PageProps {
  searchParams: Promise<{
    q?: string;
    archetype?: string;
    sort?: string;
  }>;
}

function TabIcon({
  icon,
  active,
}: {
  icon: "layers" | "flame" | "users" | "bag";
  active: boolean;
}) {
  const cls = cn(
    "h-4 w-4 shrink-0",
    active ? "text-white" : "text-saffron/85 group-hover:text-saffron"
  );
  if (icon === "flame") return <Flame className={cls} />;
  if (icon === "users") return <Users className={cls} />;
  if (icon === "bag") return <ShoppingBag className={cls} />;
  return <Layers className={cls} />;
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
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.search}
        imageAlt="Sacred offerings, brass lamps, and devotional essentials"
        eyebrow="Unified Catalog Search"
        eyebrowIcon={<Search className="h-3.5 w-3.5" />}
        secondaryBadge={`${total} ${total === 1 ? "Offering" : "Offerings"} · ${currency}`}
        title="Find a Ritual, Consultation, or Sacred Item"
        description="Search across Pujas, Homams, Astrology, Vastu consultations, and pure Pooja Samagri with transparent INR & USD pricing."
        className="mb-6"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Desktop Sidebar Menu */}
        <aside aria-label="Filter by Offering Type" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-sand-border bg-surface/95 p-4 shadow-xs">
            <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
              OFFERING TYPE
            </p>
            <ul className="space-y-1">
              {ARCHETYPE_TABS.map((tab) => {
                const isActive =
                  (tab.value === "ALL" && !activeArchetype) || tab.value === activeArchetype;
                return (
                  <li key={tab.value}>
                    <Link
                      href={buildTabHref(tab.value)}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                        isActive
                          ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                          : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                      )}
                    >
                      <TabIcon icon={tab.icon} active={isActive} />
                      <span>{tab.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        {/* Main Search & Results Column */}
        <div className="min-w-0 space-y-6 lg:col-span-9">
          <div className="rounded-2xl border border-sand-border bg-surface p-4 shadow-xs sm:p-5">
            <form action="/search" method="GET" className="flex flex-col gap-2.5 sm:flex-row">
              {activeArchetype ? (
                <input type="hidden" name="archetype" value={activeArchetype} />
              ) : null}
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

            {/* Mobile type tabs */}
            <div className="mt-4 flex flex-wrap gap-2 lg:hidden">
              {ARCHETYPE_TABS.map((tab) => {
                const isActive =
                  (tab.value === "ALL" && !activeArchetype) || tab.value === activeArchetype;
                return (
                  <Link
                    key={tab.value}
                    href={buildTabHref(tab.value)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-saffron text-white"
                        : "border border-sand-border bg-canvas text-ink-muted hover:border-saffron hover:text-saffron"
                    }`}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>

            <p className="mt-3 text-xs font-medium text-ink-muted">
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
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <CatalogCard key={item.id} item={item} currency={currency} inrPerUsd={fx.inrPerUsd} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-sand-border bg-surface p-10 text-center shadow-xs">
              <h2 className="font-serif text-xl font-bold text-ink">No results found</h2>
              <p className="mt-2 text-sm text-ink-muted">
                We couldn&apos;t find an offering matching your search. Try searching by deity,
                ritual type, or browse all offerings.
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
      </div>
    </div>
  );
}
