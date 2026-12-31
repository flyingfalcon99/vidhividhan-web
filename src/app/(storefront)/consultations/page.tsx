import type { Metadata } from "next";
import { CatalogBrowseView } from "@/components/catalog/catalog-browse-view";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import { listCatalogItems, listCategories } from "@/modules/catalog/catalog.service";
import type { CatalogSortOption, LifeGoal } from "@/modules/catalog/catalog.types";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const metadata: Metadata = {
  title: "Astrology, Vastu Shastra & Purohit Consultations",
  description:
    "Book 1-on-1 Janma Kundali astrology readings, non-demolition Vastu Shastra home/office audits, and experienced Vedic purohits.",
};

const CONSULTATION_GOALS: readonly LifeGoal[] = ["astrology", "vastu", "purohit"];

interface PageProps {
  searchParams: Promise<{
    category?: string;
    goal?: string;
    sort?: string;
    q?: string;
  }>;
}

export default async function ConsultationsPage({ searchParams }: PageProps) {
  const [params, currency, fx] = await Promise.all([
    searchParams,
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  const [{ items, total, query }, categories] = await Promise.all([
    listCatalogItems({
      archetype: "CONSULTATION",
      category: params.category,
      goal: params.goal as LifeGoal | undefined,
      sort: params.sort as CatalogSortOption | undefined,
      q: params.q,
    }),
    listCategories("CONSULTATION"),
  ]);

  return (
    <CatalogBrowseView
      eyebrow="1-on-1 Vedic Guidance"
      heading="Jyotish Astrology, Vastu Shastra & Purohit Services"
      subheading="Consult experienced Vedic astrologers, Vastu specialists, and senior purohits via live video, phone, or in-person ceremonies tailored to your family's needs."
      heroImageUrl={PAGE_HERO_IMAGES.consultations}
      basePath="/consultations"
      items={items}
      total={total}
      currency={currency}
      inrPerUsd={fx.inrPerUsd}
      categories={categories}
      goals={CONSULTATION_GOALS}
      deities={[]}
      activeCategory={query.category}
      activeGoal={query.goal}
      activeSort={query.sort}
      activeQuery={query.q}
      searchPlaceholder="Search Kundali, Vastu, Griha Pravesh, Purohit..."
    />
  );
}
