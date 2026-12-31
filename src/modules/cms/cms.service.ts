import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { blogPost, cmsPage, festivalCampaign } from "@/db/schema/cms";
import { getEnv } from "@/lib/env";
import type { BlogPostDto, CmsPageContent, FestivalCampaignDto, MarketingBlock } from "./cms.types";

/**
 * Day-1 Guardrail #2 (CMS Service Boundary):
 * All storefront pages load marketing/SEO, blog (Gyan Ganga), and festival campaign content
 * strictly through this module.
 * - Option A (current): Reads from `commerce.cms_page`, `commerce.blog_post`, `commerce.festival_campaign`.
 * - Option E (future): Swap internals here to Payload CMS 3.0 Local API (`payload.find`)
 *   with zero changes to storefront React components.
 */

const DEFAULT_HOME_PAGE: CmsPageContent = {
  slug: "home",
  title: "Vidhividhan — Authentic Vedic Rituals, Astrology & Pooja Essentials",
  metaTitle: "Vidhividhan — Book Online Pooja, Vedic Rituals, Astrology & Vastu",
  metaDescription:
    "Authentic Vedic rituals, homams, anushthans, personalized kundali astrology, Vastu consultations, and sacred pooja samagri — delivered worldwide in INR & USD.",
  blocks: [
    {
      type: "hero",
      eyebrow: "Sacred Traditions · Modern Precision",
      heading: "Authentic Vedic Rituals, Astrology & Sacred Essentials — Wherever You Are",
      subheading:
        "Connect with verified Vedic pandits and experienced astrologers for personalized online pujas, dosh nivaran homams, Vastu consultations, and pure pooja samagri.",
      primaryCta: { label: "Explore Online Pujas", href: "/pujas" },
      secondaryCta: { label: "Book Astrology / Vastu", href: "/astrology" },
      highlights: [
        "Personalized Sankalp & Live/Recorded Rituals",
        "Seamless INR (UPI/GST) & Global USD Checkout",
        "Verified Vedic Pandits & Authentic Samagri",
      ],
    },
    {
      type: "trustBar",
      items: [
        {
          title: "Verified Vedic Purohits",
          description: "Experienced acharyas trained in traditional shastra & mantra vidhi.",
        },
        {
          title: "Personalized Sankalp",
          description: "Every ceremony includes your family names, Gotra, and sacred intention.",
        },
        {
          title: "India & Global Devotees",
          description: "Transparent INR & USD pricing with instant GST & international receipts.",
        },
        {
          title: "Authentic Pooja Samagri",
          description: "Curated sacred kits and ritual items sourced with purity.",
        },
      ],
    },
    {
      type: "categoryGrid",
      eyebrow: "Sacred Offerings",
      heading: "Guided by Ancient Wisdom for Every Life Milestone",
      subheading:
        "Choose a ceremony by life intention, consult our Jyotish & Vastu specialists, or order authentic ritual essentials.",
      items: [
        {
          slug: "online-poojas",
          title: "Online & Temple Poojas",
          subtitle:
            "Health, wealth, marriage, career & festival rituals with personalized Sankalp.",
          tag: "Most Popular",
          href: "/pujas",
        },
        {
          slug: "dosh-nivaran-homam",
          title: "Dosh Nivaran & Homams",
          subtitle: "Shani, Rahu-Ketu, Manglik, Navagraha Shanti & Vedic fire anushthans.",
          tag: "Vedic Remedies",
          href: "/pujas?goal=dosh-nivaran",
        },
        {
          slug: "astrology-kundali",
          title: "Astrology Charts & Reports",
          subtitle: "Interactive D1/D9/D10 Kundli preview, PDF reports & 1-on-1 Jyotish readings.",
          tag: "Jyotish",
          href: "/astrology",
        },
        {
          slug: "vastu-consultation",
          title: "Vastu Shastra Guidance",
          subtitle: "Harmonize home, office & commercial layouts without structural demolition.",
          tag: "Home & Office",
          href: "/consultations?goal=vastu",
        },
        {
          slug: "gyan-ganga",
          title: "Gyan Ganga & Festival Guides",
          subtitle: "Authentic Vedic articles, Muhurat explainers, and seasonal Anushthan bundles.",
          tag: "Knowledge Hub",
          href: "/blog",
        },
        {
          slug: "pooja-samagri-shop",
          title: "Pooja Essentials & Shop",
          subtitle: "Pure havan samagri, energized yantras, rudraksha & devotional kits.",
          tag: "Sacred Store",
          href: "/shop",
        },
      ],
    },
    {
      type: "faq",
      heading: "Frequently Asked Questions",
      items: [
        {
          question: "How do online pujas and personalized Sankalp work?",
          answer:
            "When booking a puja, you provide your name, Gotra, family members, and prayer intention. Our verified pandits recite your personalized Sankalp during the ritual and share live access or recorded highlights.",
        },
        {
          question: "Can devotees outside India book rituals in USD?",
          answer:
            "Yes. Vidhividhan automatically detects your region (INR for India, USD internationally) and supports global cards alongside Indian UPI, NetBanking, and GST-compliant invoicing.",
        },
        {
          question: "How do I prepare for an Astrology or Vastu consultation?",
          answer:
            "During checkout, you will submit your date, time, and place of birth for Jyotish readings — or upload your floorplan for Vastu reviews — directly inside your booking intake wizard.",
        },
      ],
    },
  ],
};

function mapBlogPost(row: typeof blogPost.$inferSelect): BlogPostDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    contentMdx: row.contentMdx,
    coverImageUrl: row.coverImageUrl,
    category: row.category,
    tags: row.tags ?? [],
    relatedItemIds: row.relatedItemIds ?? [],
    authorName: row.authorName,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    readingTimeMin: row.readingTimeMin,
    published: row.published,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapCampaign(row: typeof festivalCampaign.$inferSelect): FestivalCampaignDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    eyebrow: row.eyebrow,
    heroImageUrl: row.heroImageUrl,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    featuredItemIds: row.featuredItemIds ?? [],
    promoCouponCode: row.promoCouponCode,
    blocks: (row.blocks ?? []) as MarketingBlock[],
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    published: row.published,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getPageBySlug(slug: string): Promise<CmsPageContent | null> {
  const { DATABASE_URL } = getEnv();

  if (DATABASE_URL) {
    try {
      const rows = await getDb().select().from(cmsPage).where(eq(cmsPage.slug, slug)).limit(1);
      const record = rows[0];
      if (record && record.published) {
        return {
          slug: record.slug,
          title: record.title,
          metaTitle: record.metaTitle ?? record.title,
          metaDescription: record.metaDescription ?? "",
          blocks: record.blocks as MarketingBlock[],
        };
      }
    } catch {
      // Gracefully fall back
    }
  }

  if (slug === "home") {
    return DEFAULT_HOME_PAGE;
  }

  return null;
}

export async function getHomePageContent(): Promise<CmsPageContent> {
  return (await getPageBySlug("home")) ?? DEFAULT_HOME_PAGE;
}

export async function listBlogPosts(params?: {
  category?: string;
  search?: string;
  limit?: number;
}): Promise<BlogPostDto[]> {
  if (!getEnv().DATABASE_URL) return [];
  const db = getDb();
  const conditions = [eq(blogPost.published, true)];

  if (params?.category?.trim()) {
    conditions.push(eq(blogPost.category, params.category.trim()));
  }

  if (params?.search?.trim()) {
    const q = params.search.trim();
    conditions.push(
      sql`to_tsvector('english', coalesce(${blogPost.title}, '') || ' ' || coalesce(${blogPost.excerpt}, '') || ' ' || coalesce(${blogPost.contentMdx}, '')) @@ plainto_tsquery('english', ${q})`
    );
  }

  const rows = await db
    .select()
    .from(blogPost)
    .where(and(...conditions))
    .orderBy(desc(blogPost.publishedAt), desc(blogPost.createdAt))
    .limit(params?.limit ?? 30);

  return rows.map(mapBlogPost);
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostDto | null> {
  if (!getEnv().DATABASE_URL) return null;
  const db = getDb();
  const [row] = await db
    .select()
    .from(blogPost)
    .where(and(eq(blogPost.slug, slug), eq(blogPost.published, true)))
    .limit(1);

  return row ? mapBlogPost(row) : null;
}

export async function listActiveCampaigns(options?: {
  includeUpcoming?: boolean;
}): Promise<FestivalCampaignDto[]> {
  if (!getEnv().DATABASE_URL) return [];
  const db = getDb();
  const now = new Date();
  const conditions = [eq(festivalCampaign.published, true)];

  if (!options?.includeUpcoming) {
    conditions.push(gte(festivalCampaign.endsAt, now));
  }

  const rows = await db
    .select()
    .from(festivalCampaign)
    .where(and(...conditions))
    .orderBy(desc(festivalCampaign.startsAt))
    .limit(20);

  return rows.map(mapCampaign);
}

export async function getFestivalCampaignBySlug(slug: string): Promise<FestivalCampaignDto | null> {
  if (!getEnv().DATABASE_URL) return null;
  const db = getDb();
  const [row] = await db
    .select()
    .from(festivalCampaign)
    .where(and(eq(festivalCampaign.slug, slug), eq(festivalCampaign.published, true)))
    .limit(1);

  return row ? mapCampaign(row) : null;
}
