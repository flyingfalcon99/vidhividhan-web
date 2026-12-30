import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogDetailView } from "@/components/catalog/catalog-detail-view";
import { getCatalogItemBySlug, getRelatedCatalogItems } from "@/modules/catalog/catalog.service";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCatalogItemBySlug(slug);
  if (!item || item.archetype !== "ASTROLOGY_REPORT") {
    return { title: "Astrology Report Not Found" };
  }
  return {
    title: item.metaTitle ?? item.title,
    description: item.metaDescription ?? item.shortDescription,
  };
}

export default async function AstrologyReportDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [item, currency, fx] = await Promise.all([
    getCatalogItemBySlug(slug),
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  // Commercial readiness guard: draft/unapproved reports are never exposed for purchase
  if (
    !item ||
    item.archetype !== "ASTROLOGY_REPORT" ||
    item.archetypeMeta.commercialApproved === false
  ) {
    notFound();
  }

  const related = await getRelatedCatalogItems(item, 3);

  return (
    <CatalogDetailView item={item} related={related} currency={currency} inrPerUsd={fx.inrPerUsd} />
  );
}
