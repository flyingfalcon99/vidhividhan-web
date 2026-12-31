import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand-assets";
import type { CatalogFaqItem, CatalogItemDetail } from "@/modules/catalog/catalog.types";
import type { BlogPostDto } from "@/modules/cms/cms.types";
import { buildCanonicalUrl, getSiteOrigin } from "./metadata";
import type { BreadcrumbItem, JsonLdObject } from "./seo.types";

export function buildOrganizationJsonLd(): JsonLdObject {
  const origin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_NAME,
    slogan: BRAND_TAGLINE,
    url: origin,
    logo: `${origin}/brand/vv-logo-sq.png`,
    parentOrganization: {
      "@type": "Organization",
      name: "Evexta Innovations Pvt. Ltd.",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+91-98990-29908",
        contactType: "customer support",
        availableLanguage: ["English", "Hindi"],
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

export function buildFaqJsonLd(faqs: CatalogFaqItem[]): JsonLdObject | null {
  if (!faqs || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildCatalogItemJsonLd(item: CatalogItemDetail, pathname: string): JsonLdObject {
  const url = buildCanonicalUrl(pathname);
  const priceMajor = (item.basePriceInrPaise / 100).toFixed(2);
  const isProduct = item.archetype === "PHYSICAL_PRODUCT";

  return {
    "@context": "https://schema.org",
    "@type": isProduct ? "Product" : "Service",
    name: item.title,
    description: item.shortDescription,
    url,
    ...(item.primaryImageUrl ? { image: [item.primaryImageUrl] } : {}),
    ...(isProduct
      ? {
          brand: { "@type": "Brand", name: BRAND_NAME },
          sku: item.variants[0]?.sku ?? item.slug,
        }
      : {
          provider: { "@type": "Organization", name: BRAND_NAME },
          serviceType: item.categoryName,
        }),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: priceMajor,
      availability:
        item.stockQty !== null && item.stockQty <= 0
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      url,
    },
    ...(item.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: (item.ratingAvgX100 / 100).toFixed(1),
            reviewCount: item.reviewCount,
          },
        }
      : {}),
  };
}

export function buildArticleJsonLd(post: BlogPostDto): JsonLdObject {
  const url = buildCanonicalUrl(`/blog/${post.slug}`);
  const origin = getSiteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    url,
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Person",
      name: post.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: BRAND_NAME,
      logo: {
        "@type": "ImageObject",
        url: `${origin}/brand/vv-logo-sq.png`,
      },
    },
    ...(post.coverImageUrl ? { image: [post.coverImageUrl] } : {}),
  };
}
