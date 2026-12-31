import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, Flame, Layers, Sparkles, Sun } from "lucide-react";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";
import { listBlogPosts } from "@/modules/cms/cms.service";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Gyan Ganga — Vedic Guides, Jyotish & Festival Articles",
  description:
    "Explore authentic Vedic ritual guides, festival significance, Sankalp explainers, Jyotish wisdom, and Vastu insights from Vidhividhan Acharyas.",
  pathname: "/blog",
});

interface PageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export default async function GyanGangaBlogPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [allPosts, posts] = await Promise.all([
    listBlogPosts({ limit: 50 }),
    listBlogPosts({ category: params.category, search: params.q, limit: 30 }),
  ]);

  const categoryCounts = new Map<string, number>();
  for (const post of allPosts) {
    categoryCounts.set(post.category, (categoryCounts.get(post.category) ?? 0) + 1);
  }
  const categories = Array.from(categoryCounts.entries());

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Gyan Ganga", path: "/blog" },
        ])}
      />

      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.blog}
        imageAlt="Sacred brass diya and marigold flowers for Gyan Ganga Vedic guides"
        eyebrow="Gyan Ganga · Vedic Knowledge Hub"
        eyebrowIcon={<BookOpen className="h-3.5 w-3.5" />}
        secondaryBadge={`${allPosts.length} Acharya Guides`}
        title="Sacred Wisdom, Ritual Guides & Festival Insights"
        description="Scripturally grounded explanations of Vedic pujas, Sankalp vidhi, planetary remedies, and auspicious Muhurat traditions prepared by our Acharya desk."
        className="mb-6"
      />

      {/* Mobile horizontal category pills */}
      {categories.length > 0 ? (
        <div className="mb-5 flex flex-wrap items-center gap-2 lg:hidden">
          <Link
            href="/blog"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !params.category
                ? "border-saffron bg-saffron text-white"
                : "border-sand-border bg-surface text-ink-muted hover:border-saffron/40 hover:text-saffron"
            }`}
          >
            All Topics ({allPosts.length})
          </Link>
          {categories.map(([cat, count]) => (
            <Link
              key={cat}
              href={`/blog?category=${encodeURIComponent(cat)}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                params.category === cat
                  ? "border-saffron bg-saffron text-white"
                  : "border-sand-border bg-surface text-ink-muted hover:border-saffron/40 hover:text-saffron"
              }`}
            >
              {cat} ({count})
            </Link>
          ))}
        </div>
      ) : null}

      {/* My Vidhividhan-inspired 3-col sticky sidebar + 9-col article feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <aside aria-label="Gyan Ganga Topics" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-sand-border bg-surface/95 p-4 shadow-xs">
            <nav className="space-y-5">
              <div>
                <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
                  TOPICS
                </p>
                <ul className="space-y-1">
                  <li>
                    <Link
                      href="/blog"
                      className={cn(
                        "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                        !params.category
                          ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                          : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Layers
                          className={cn(
                            "h-4 w-4 shrink-0",
                            !params.category
                              ? "text-white"
                              : "text-saffron/85 group-hover:text-saffron"
                          )}
                        />
                        <span className="truncate">All Topics</span>
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                          !params.category ? "bg-white/20 text-white" : "bg-sand text-ink-muted"
                        )}
                      >
                        {allPosts.length}
                      </span>
                    </Link>
                  </li>
                  {categories.map(([cat, count]) => {
                    const active = params.category === cat;
                    return (
                      <li key={cat}>
                        <Link
                          href={`/blog?category=${encodeURIComponent(cat)}`}
                          className={cn(
                            "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                            active
                              ? "bg-gradient-to-r from-[#d65a18] to-saffron text-white shadow-xs"
                              : "text-ink hover:bg-saffron-soft/75 hover:text-saffron"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <BookOpen
                              className={cn(
                                "h-4 w-4 shrink-0",
                                active ? "text-white" : "text-saffron/85 group-hover:text-saffron"
                              )}
                            />
                            <span className="truncate">{cat}</span>
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                              active ? "bg-white/20 text-white" : "bg-sand text-ink-muted"
                            )}
                          >
                            {count}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <p className="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-ink-muted/85 uppercase">
                  EXPLORE VIDHIVIDHAN
                </p>
                <ul className="space-y-1">
                  <li>
                    <Link
                      href="/pujas"
                      className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <Flame className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                      <span>Book Online Poojas</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/astrology"
                      className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <Sun className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                      <span>Kundli &amp; Astrology</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/festivals"
                      className="group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-saffron-soft/75 hover:text-saffron"
                    >
                      <Sparkles className="h-4 w-4 shrink-0 text-saffron/85 group-hover:text-saffron" />
                      <span>Festival Campaigns</span>
                    </Link>
                  </li>
                </ul>
              </div>
            </nav>
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {posts.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {posts.map((post) => (
                <Card
                  key={post.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl p-0 transition-shadow hover:shadow-md"
                >
                  {post.coverImageUrl ? (
                    <Link
                      href={`/blog/${post.slug}`}
                      className="block aspect-[16/9] overflow-hidden bg-sand"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                    </Link>
                  ) : null}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                        <Badge variant="saffron">{post.category}</Badge>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {post.readingTimeMin} min read
                        </span>
                      </div>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="mt-3 block font-serif text-xl font-bold text-ink transition-colors hover:text-saffron"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-sand-border pt-4 text-xs">
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <Calendar className="h-3.5 w-3.5" />
                        {post.publishedAt
                          ? post.publishedAt.slice(0, 10)
                          : post.createdAt.slice(0, 10)}
                      </span>
                      <Link
                        href={`/blog/${post.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-saffron hover:underline"
                      >
                        Read Guide <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="rounded-2xl p-10 text-center">
              <h2 className="font-serif text-xl font-bold text-ink">
                Vedic Articles Publishing Soon
              </h2>
              <p className="mt-2 text-sm text-ink-muted">
                Our Acharya desk is curating detailed guides on Sankalp, Muhurat, and seasonal
                festivals.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
