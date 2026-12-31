import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock } from "lucide-react";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
  const posts = await listBlogPosts({ category: params.category, search: params.q, limit: 30 });
  const categories = Array.from(new Set(posts.map((p) => p.category)));

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Gyan Ganga", path: "/blog" },
        ])}
      />

      <header className="rounded-3xl border border-sand-border bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] px-6 py-10 text-white sm:px-10">
        <Badge variant="saffron" className="mb-3 border-gold/40 bg-gold/15 text-amber-200">
          <BookOpen className="h-3.5 w-3.5" />
          Gyan Ganga · Vedic Knowledge Hub
        </Badge>
        <h1 className="font-serif text-3xl font-bold text-white sm:text-5xl">
          Sacred Wisdom, Ritual Guides &amp; Festival Insights
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-50/85">
          Scripturally grounded explanations of Vedic pujas, Sankalp vidhi, planetary remedies, and
          auspicious Muhurat traditions prepared by our Acharya desk.
        </p>
      </header>

      {categories.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/blog"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !params.category
                ? "border-saffron bg-saffron text-white"
                : "border-sand-border bg-surface text-ink-muted hover:border-saffron/40 hover:text-saffron"
            }`}
          >
            All Topics
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/blog?category=${encodeURIComponent(cat)}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                params.category === cat
                  ? "border-saffron bg-saffron text-white"
                  : "border-sand-border bg-surface text-ink-muted hover:border-saffron/40 hover:text-saffron"
              }`}
            >
              {cat}
            </Link>
          ))}
        </div>
      ) : null}

      {posts.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Card key={post.id} className="flex flex-col justify-between overflow-hidden p-0">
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
                    {post.publishedAt ? post.publishedAt.slice(0, 10) : post.createdAt.slice(0, 10)}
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
        <Card className="p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-ink">Vedic Articles Publishing Soon</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Our Acharya desk is curating detailed guides on Sankalp, Muhurat, and seasonal
            festivals.
          </p>
        </Card>
      )}
    </div>
  );
}
