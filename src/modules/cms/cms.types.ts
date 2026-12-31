import { z } from "zod";
import type { RedirectOrigin } from "@/db/schema/cms";

export interface HeroBlockData {
  type: "hero";
  eyebrow: string;
  heading: string;
  subheading: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  highlights: string[];
}

export interface CategoryCardItem {
  slug: string;
  title: string;
  subtitle: string;
  tag: string;
  href: string;
}

export interface CategoryGridBlockData {
  type: "categoryGrid";
  eyebrow: string;
  heading: string;
  subheading: string;
  items: CategoryCardItem[];
}

export interface TrustBarBlockData {
  type: "trustBar";
  items: Array<{
    title: string;
    description: string;
  }>;
}

export interface FaqBlockData {
  type: "faq";
  heading: string;
  items: Array<{
    question: string;
    answer: string;
  }>;
}

export interface CountdownBannerBlockData {
  type: "countdownBanner";
  eyebrow: string;
  heading: string;
  subheading: string;
  endsAtIso: string;
  promoCode?: string | null;
  ctaLabel: string;
  ctaHref: string;
}

export interface PujaBundleGridBlockData {
  type: "pujaBundleGrid";
  eyebrow: string;
  heading: string;
  subheading?: string;
  itemSlugs: string[];
}

export interface TestimonialStripBlockData {
  type: "testimonialStrip";
  heading: string;
  items: Array<{
    quote: string;
    author: string;
    location: string;
    ritual: string;
  }>;
}

export type MarketingBlock =
  | HeroBlockData
  | CategoryGridBlockData
  | TrustBarBlockData
  | FaqBlockData
  | CountdownBannerBlockData
  | PujaBundleGridBlockData
  | TestimonialStripBlockData;

export interface CmsPageContent {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  blocks: MarketingBlock[];
}

export interface BlogPostDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentMdx: string;
  coverImageUrl: string | null;
  category: string;
  tags: string[];
  relatedItemIds: string[];
  authorName: string;
  metaTitle: string | null;
  metaDescription: string | null;
  readingTimeMin: number;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FestivalCampaignDto {
  id: string;
  slug: string;
  name: string;
  eyebrow: string;
  heroImageUrl: string | null;
  startsAt: string;
  endsAt: string;
  featuredItemIds: string[];
  promoCouponCode: string | null;
  blocks: MarketingBlock[];
  metaTitle: string | null;
  metaDescription: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UrlRedirectRule {
  id: string;
  sourcePath: string;
  targetPath: string;
  statusCode: number;
  sourceOrigin: RedirectOrigin;
  active: boolean;
  hitCount: number;
  lastHitAt: string | null;
  createdAt: string;
}

export const blogPostInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Lowercase slug with hyphens only"),
  title: z.string().trim().min(4).max(200),
  excerpt: z.string().trim().min(10).max(500),
  contentMdx: z.string().trim().min(20),
  coverImageUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  category: z.string().trim().min(2).max(80).default("Vedic Guides"),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  relatedItemIds: z.array(z.string().trim().min(1)).max(6).default([]),
  authorName: z.string().trim().min(2).max(100).default("Vidhividhan Acharya Desk"),
  metaTitle: z.string().trim().max(180).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
  readingTimeMin: z.number().int().min(1).max(60).default(5),
  published: z.boolean().default(false),
});

export const festivalCampaignInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Lowercase slug with hyphens only"),
  name: z.string().trim().min(3).max(180),
  eyebrow: z.string().trim().min(2).max(100).default("Sacred Festival Special"),
  heroImageUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  featuredItemIds: z.array(z.string().trim().min(1)).max(12).default([]),
  promoCouponCode: z.string().trim().toUpperCase().max(40).optional().nullable(),
  blocks: z.array(z.record(z.unknown())).default([]),
  metaTitle: z.string().trim().max(180).optional().nullable(),
  metaDescription: z.string().trim().max(320).optional().nullable(),
  published: z.boolean().default(false),
});

export const urlRedirectInputSchema = z.object({
  sourcePath: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .transform((p) => {
      const withLeading = p.startsWith("/") ? p : `/${p}`;
      const cleaned = withLeading.replace(/\/+$/, "").toLowerCase();
      return cleaned || "/";
    }),
  targetPath: z
    .string()
    .trim()
    .min(1)
    .max(400)
    .refine((p) => p.startsWith("/") || p.startsWith("https://"), {
      message: "Target path must start with / or https://",
    }),
  statusCode: z.union([z.literal(301), z.literal(308)]).default(301),
  active: z.boolean().default(true),
});
