import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlockRenderer } from "@/components/blocks/block-renderer";
import { CountdownBannerBlock } from "@/components/blocks/countdown-banner-block";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getFeaturedOfferings } from "@/modules/catalog/catalog.service";
import { getFestivalCampaignBySlug } from "@/modules/cms/cms.service";
import { getActiveFxRate, getRequestCurrency } from "@/modules/currency/fx.service";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const campaign = await getFestivalCampaignBySlug(slug);
  if (!campaign) return { title: "Festival Campaign Not Found" };
  return buildPageMetadata({
    title: campaign.metaTitle ?? campaign.name,
    description: campaign.metaDescription ?? `${campaign.eyebrow} — ${campaign.name}`,
    pathname: `/festivals/${campaign.slug}`,
    imageUrl: campaign.heroImageUrl,
  });
}

export default async function FestivalCampaignDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [campaign, featuredOfferings, currency, fx] = await Promise.all([
    getFestivalCampaignBySlug(slug),
    getFeaturedOfferings(6),
    getRequestCurrency(),
    getActiveFxRate(),
  ]);

  if (!campaign) notFound();

  const hasCustomCountdown = campaign.blocks.some((b) => b.type === "countdownBanner");

  return (
    <div className="pb-14">
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Festivals", path: "/festivals" },
          { name: campaign.name, path: `/festivals/${campaign.slug}` },
        ])}
      />

      {!hasCustomCountdown ? (
        <CountdownBannerBlock
          data={{
            type: "countdownBanner",
            eyebrow: campaign.eyebrow,
            heading: campaign.name,
            subheading:
              campaign.metaDescription ??
              "Reserve your personalized Sankalp spot with verified Vedic acharyas before registration closes.",
            endsAtIso: campaign.endsAt,
            promoCode: campaign.promoCouponCode,
            ctaLabel: "Explore Festival Pujas",
            ctaHref: "#festival-offerings",
          }}
        />
      ) : null}

      <BlockRenderer blocks={campaign.blocks} />

      <section id="festival-offerings" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="font-serif text-3xl font-bold text-ink">
          Featured {campaign.name} Offerings
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredOfferings.map((item) => (
            <CatalogCard key={item.id} item={item} currency={currency} inrPerUsd={fx.inrPerUsd} />
          ))}
        </div>
      </section>
    </div>
  );
}
