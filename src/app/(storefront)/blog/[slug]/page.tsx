import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getBlogPostBySlug } from "@/modules/cms/cms.service";
import { buildArticleJsonLd, buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: "Article Not Found" };
  return buildPageMetadata({
    title: post.metaTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt,
    pathname: `/blog/${post.slug}`,
    imageUrl: post.coverImageUrl,
    type: "article",
    publishedTime: post.publishedAt,
  });
}

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  const paragraphs = post.contentMdx
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <JsonLdScript
        data={[
          buildArticleJsonLd(post),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Gyan Ganga", path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />

      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-saffron"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Gyan Ganga
      </Link>

      <header className="mt-5 border-b border-sand-border pb-6">
        <Badge variant="saffron">{post.category}</Badge>
        <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-ink sm:text-4xl">
          {post.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted">{post.excerpt}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-saffron" />
            {post.authorName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-saffron" />
            {post.publishedAt ? post.publishedAt.slice(0, 10) : post.createdAt.slice(0, 10)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-saffron" />
            {post.readingTimeMin} min read
          </span>
        </div>
      </header>

      {post.coverImageUrl ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-sand-border bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="max-h-[420px] w-full object-cover"
          />
        </div>
      ) : null}

      <div className="mt-8 space-y-5 text-base leading-8 text-ink">
        {paragraphs.map((para, idx) =>
          para.startsWith("## ") ? (
            <h2 key={idx} className="pt-3 font-serif text-2xl font-bold text-ink">
              {para.replace(/^##\s+/, "")}
            </h2>
          ) : para.startsWith("### ") ? (
            <h3 key={idx} className="pt-2 font-serif text-xl font-bold text-ink">
              {para.replace(/^###\s+/, "")}
            </h3>
          ) : (
            <p key={idx} className="whitespace-pre-line text-ink/90">
              {para}
            </p>
          )
        )}
      </div>

      <Card className="mt-12 flex flex-wrap items-center justify-between gap-4 border-saffron/30 bg-saffron-soft/45 p-6">
        <div>
          <h2 className="font-serif text-xl font-bold text-ink">
            Ready to Perform a Personalized Vedic Ritual?
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Book an auspicious online Puja or Jyotish consultation with verified Vidhividhan
            acharyas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "sm" })}>
            Explore Online Poojas
          </Link>
          <Link href="/astrology" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Astrology Charts
          </Link>
        </div>
      </Card>
    </article>
  );
}
