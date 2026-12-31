import type { Metadata } from "next";
import { CatalogBrowseView } from "@/components/catalog/catalog-browse-view";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import { listCatalogItems, listCategories } from "@/modules/catalog/catalog.service";
import type { CatalogSortOption, LifeGoal } from "@/modules/catalog/catalog.types";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const metadata: Metadata = {
  title: "Sacred Pooja Samagri, Yantras & Rudraksha Shop",
  description:
    "Order authentic havan samagri kits, energized brass Shree Yantras, certified Nepali Rudraksha malas, and pure brass pooja essentials delivered across India and worldwide.",
};

const SHOP_GOALS: readonly LifeGoal[] = ["samagri", "wealth", "health"];

interface PageProps {
  searchParams: Promise<{
    category?: string;
    goal?: string;
    sort?: string;
    q?: string;
  }>;
}

export default async function ShopPage({ searchParams }: PageProps) {
  const [params, currency, fx] = await Promise.all([
    searchParams,
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  const [{ items, total, query }, categories] = await Promise.all([
    listCatalogItems({
      archetype: "PHYSICAL_PRODUCT",
      category: params.category,
      goal: params.goal as LifeGoal | undefined,
      sort: params.sort as CatalogSortOption | undefined,
      q: params.q,
    }),
    listCategories("PHYSICAL_PRODUCT"),
  ]);

  return (
    <CatalogBrowseView
      eyebrow="Pure Ritual Essentials"
      heading="Sacred Pooja Samagri, Energized Yantras & Brassware"
      subheading="Carefully sourced havan samagri, lab-certified Nepali Rudraksha, Prana-Pratishtha yantras, and traditional pooja thalis packed with care for India and international shipping."
      heroImageUrl={PAGE_HERO_IMAGES.shop}
      basePath="/shop"
      items={items}
      total={total}
      currency={currency}
      inrPerUsd={fx.inrPerUsd}
      categories={categories}
      goals={SHOP_GOALS}
      deities={[]}
      activeCategory={query.category}
      activeGoal={query.goal}
      activeSort={query.sort}
      activeQuery={query.q}
      searchPlaceholder="Search Havan Samagri, Shree Yantra, Rudraksha, Thali..."
    />
  );
}
