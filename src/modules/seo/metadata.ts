import type { Metadata } from "next";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand-assets";

export function getSiteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "https://vidhividhan-web.vercel.app";
  return raw.replace(/\/+$/, "");
}

export function buildCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${getSiteOrigin()}${normalized}`;
}

export function buildPageMetadata(params: {
  title: string;
  description: string;
  pathname: string;
  imageUrl?: string | null;
  type?: "website" | "article";
  publishedTime?: string | null;
}): Metadata {
  const canonical = buildCanonicalUrl(params.pathname);
  const image = params.imageUrl || `${getSiteOrigin()}/brand/vv-logo-sq.png`;

  return {
    title: params.title,
    description: params.description,
    alternates: { canonical },
    openGraph: {
      title: params.title,
      description: params.description,
      url: canonical,
      siteName: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
      type: params.type ?? "website",
      ...(params.publishedTime ? { publishedTime: params.publishedTime } : {}),
      images: [{ url: image, alt: params.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: params.title,
      description: params.description,
      images: [image],
    },
  };
}
