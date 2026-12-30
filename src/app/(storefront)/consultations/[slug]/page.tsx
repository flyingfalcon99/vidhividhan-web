import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogDetailView } from "@/components/catalog/catalog-detail-view";
import { getCatalogItemBySlug, getRelatedCatalogItems } from "@/modules/catalog/catalog.service";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCatalogItemBySlug(slug);
  if (!item || item.archetype !== "CONSULTATION") {
    return { title: "Consultation Not Found" };
  }
  return {
    title: item.metaTitle ?? item.title,
    description: item.metaDescription ?? item.shortDescription,
  };
}

export default async function ConsultationDetailPage({ params }: PageProps) {
  const [{ slug }, currency, fx] = await Promise.all([
    params,
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  const item = await getCatalogItemBySlug(slug);
  if (!item || item.archetype !== "CONSULTATION") {
    notFound();
  }

  const related = await getRelatedCatalogItems(
    { id: item.id, archetype: item.archetype, categorySlug: item.categorySlug },
    3
  );

  return (
    <CatalogDetailView item={item} related={related} currency={currency} inrPerUsd={fx.inrPerUsd} />
  );
}
