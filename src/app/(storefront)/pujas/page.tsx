import type { Metadata } from "next";
import { CatalogBrowseView } from "@/components/catalog/catalog-browse-view";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import {
  listAvailableDeities,
  listCatalogItems,
  listCategories,
} from "@/modules/catalog/catalog.service";
import type { CatalogSortOption, LifeGoal } from "@/modules/catalog/catalog.types";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const metadata: Metadata = {
  title: "Online Poojas, Homams & Vedic Rituals",
  description:
    "Book authentic online pujas, dosh nivaran ceremonies, homams, and festival anushthans performed by verified Vedic pandits with personalized Sankalp.",
};

const PUJA_GOALS: readonly LifeGoal[] = [
  "wealth",
  "health",
  "dosh-nivaran",
  "homam",
  "marriage",
  "career",
];

interface PageProps {
  searchParams: Promise<{
    category?: string;
    goal?: string;
    deity?: string;
    sort?: string;
    q?: string;
  }>;
}

export default async function PujasPage({ searchParams }: PageProps) {
  const [params, currency, fx] = await Promise.all([
    searchParams,
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  const [{ items, total, query }, categories, deities] = await Promise.all([
    listCatalogItems({
      archetype: "PUJA_RITUAL",
      category: params.category,
      goal: params.goal as LifeGoal | undefined,
      deity: params.deity,
      sort: params.sort as CatalogSortOption | undefined,
      q: params.q,
    }),
    listCategories("PUJA_RITUAL"),
    listAvailableDeities("PUJA_RITUAL"),
  ]);

  return (
    <CatalogBrowseView
      eyebrow="Authentic Vedic Ceremonies"
      heading="Online Poojas, Dosh Nivaran & Vedic Homams"
      subheading="Performed by learned acharyas with your personalized Sankalp (name, Gotra, and intention), complete samagri, and live or recorded ritual highlights."
      heroImageUrl={PAGE_HERO_IMAGES.pujas}
      basePath="/pujas"
      items={items}
      total={total}
      currency={currency}
      inrPerUsd={fx.inrPerUsd}
      categories={categories}
      goals={PUJA_GOALS}
      deities={deities}
      activeCategory={query.category}
      activeGoal={query.goal}
      activeDeity={query.deity}
      activeSort={query.sort}
      activeQuery={query.q}
      searchPlaceholder="Search Satyanarayan, Shani, Mahalakshmi, Homam..."
    />
  );
}
