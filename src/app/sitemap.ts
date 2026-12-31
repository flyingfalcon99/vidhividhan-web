import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { catalogItem } from "@/db/schema/catalog";
import { blogPost, festivalCampaign } from "@/db/schema/cms";
import { getEnv } from "@/lib/env";
import { getCatalogItemHref } from "@/modules/catalog/catalog.types";
import { getSiteOrigin } from "@/modules/seo/metadata";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${origin}/pujas`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${origin}/astrology`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${origin}/consultations`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    { url: `${origin}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${origin}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${origin}/festivals`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/tirth-yatra`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${origin}/temples`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  if (!getEnv().DATABASE_URL) {
    return staticRoutes;
  }

  try {
    const db = getDb();
    const [items, posts, festivals] = await Promise.all([
      db
        .select({
          slug: catalogItem.slug,
          archetype: catalogItem.archetype,
          updatedAt: catalogItem.updatedAt,
        })
        .from(catalogItem)
        .where(eq(catalogItem.published, true)),
      db
        .select({ slug: blogPost.slug, updatedAt: blogPost.updatedAt })
        .from(blogPost)
        .where(eq(blogPost.published, true)),
      db
        .select({ slug: festivalCampaign.slug, updatedAt: festivalCampaign.updatedAt })
        .from(festivalCampaign)
        .where(eq(festivalCampaign.published, true)),
    ]);

    return [
      ...staticRoutes,
      ...items.map((item) => ({
        url: `${origin}${getCatalogItemHref(item.archetype, item.slug)}`,
        lastModified: item.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...posts.map((post) => ({
        url: `${origin}/blog/${post.slug}`,
        lastModified: post.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
      ...festivals.map((fest) => ({
        url: `${origin}/festivals/${fest.slug}`,
        lastModified: fest.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
