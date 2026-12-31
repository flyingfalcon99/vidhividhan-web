"use client";

import * as React from "react";
import { BookOpen, Calendar, CheckCircle2, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import type { BlogPostDto, FestivalCampaignDto } from "@/modules/cms/cms.types";

export interface CmsManagerProps {
  initialBlogs: BlogPostDto[];
  initialFestivals: FestivalCampaignDto[];
}

export function CmsManager({ initialBlogs, initialFestivals }: CmsManagerProps) {
  const [tab, setTab] = React.useState<"blogs" | "festivals">("blogs");
  const [blogs, setBlogs] = React.useState<BlogPostDto[]>(initialBlogs);
  const [festivals, setFestivals] = React.useState<FestivalCampaignDto[]>(initialFestivals);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  // New blog fields
  const [blogTitle, setBlogTitle] = React.useState("");
  const [blogSlug, setBlogSlug] = React.useState("");
  const [blogCategory, setBlogCategory] = React.useState("Vedic Guides");
  const [blogExcerpt, setBlogExcerpt] = React.useState("");
  const [blogContent, setBlogContent] = React.useState("");
  const [blogPublished, setBlogPublished] = React.useState(true);

  // New festival fields
  const [festName, setFestName] = React.useState("");
  const [festSlug, setFestSlug] = React.useState("");
  const [festEyebrow, setFestEyebrow] = React.useState("Sacred Festival Special");
  const [festCoupon, setFestCoupon] = React.useState("");
  const [festEndsDate, setFestEndsDate] = React.useState("2026-11-06");
  const [festPublished, setFestPublished] = React.useState(true);

  async function handleCreateBlog(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const slug =
        blogSlug.trim() ||
        blogTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      const res = await fetch("/api/admin/cms/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: blogTitle,
          slug,
          category: blogCategory,
          excerpt: blogExcerpt,
          contentMdx: blogContent,
          published: blogPublished,
        }),
      });
      const data = (await res.json()) as { post?: BlogPostDto; error?: string };
      if (!res.ok || !data.post) throw new Error(data.error ?? "Failed to save blog.");
      setBlogs((prev) => [data.post!, ...prev]);
      setBlogTitle("");
      setBlogSlug("");
      setBlogExcerpt("");
      setBlogContent("");
      setMessage(`Published "${data.post.title}" & revalidated /blog.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error creating blog post.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleBlogPublish(post: BlogPostDto) {
    const res = await fetch(`/api/admin/cms/blogs/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !post.published }),
    });
    if (res.ok) {
      const data = (await res.json()) as { post: BlogPostDto };
      setBlogs((prev) => prev.map((b) => (b.id === post.id ? data.post : b)));
    }
  }

  async function handleDeleteBlog(id: string) {
    const res = await fetch(`/api/admin/cms/blogs/${id}`, { method: "DELETE" });
    if (res.ok) setBlogs((prev) => prev.filter((b) => b.id !== id));
  }

  async function handleCreateFestival(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const slug =
        festSlug.trim() ||
        festName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      const res = await fetch("/api/admin/cms/festivals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: festName,
          slug,
          eyebrow: festEyebrow,
          startsAt: new Date().toISOString(),
          endsAt: new Date(`${festEndsDate}T23:59:59Z`).toISOString(),
          promoCouponCode: festCoupon.trim() || null,
          published: festPublished,
          blocks: [],
        }),
      });
      const data = (await res.json()) as { festival?: FestivalCampaignDto; error?: string };
      if (!res.ok || !data.festival) throw new Error(data.error ?? "Failed to create campaign.");
      setFestivals((prev) => [data.festival!, ...prev]);
      setFestName("");
      setFestSlug("");
      setFestCoupon("");
      setMessage(`Created campaign "${data.festival.name}" & revalidated /festivals.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error creating campaign.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteFestival(id: string) {
    const res = await fetch(`/api/admin/cms/festivals/${id}`, { method: "DELETE" });
    if (res.ok) setFestivals((prev) => prev.filter((f) => f.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={tab === "blogs" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("blogs")}
        >
          <BookOpen className="h-4 w-4" />
          Gyan Ganga Articles ({blogs.length})
        </Button>
        <Button
          type="button"
          variant={tab === "festivals" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("festivals")}
        >
          <Sparkles className="h-4 w-4" />
          Festival Campaigns ({festivals.length})
        </Button>
      </div>

      {message ? (
        <div className="flex items-center gap-2 rounded-xl border border-teal-trust/30 bg-teal-soft px-4 py-3 text-xs font-semibold text-teal-trust">
          <CheckCircle2 className="h-4 w-4" />
          {message}
        </div>
      ) : null}

      {tab === "blogs" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardTitle>New Gyan Ganga Article</CardTitle>
            <CardDescription className="mt-1">
              Publishes directly via <code>cms.service.ts</code> with instant ISR revalidation.
            </CardDescription>
            <form onSubmit={(e) => void handleCreateBlog(e)} className="mt-4 space-y-3.5">
              <div>
                <Label htmlFor="blog-title">Title</Label>
                <Input
                  id="blog-title"
                  required
                  value={blogTitle}
                  onChange={(e) => setBlogTitle(e.target.value)}
                  placeholder="Significance of Sankalp in Online Vedic Pujas"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="blog-slug">Slug (optional)</Label>
                  <Input
                    id="blog-slug"
                    value={blogSlug}
                    onChange={(e) => setBlogSlug(e.target.value)}
                    placeholder="auto-generated"
                  />
                </div>
                <div>
                  <Label htmlFor="blog-cat">Category</Label>
                  <Input
                    id="blog-cat"
                    value={blogCategory}
                    onChange={(e) => setBlogCategory(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="blog-excerpt">Excerpt</Label>
                <Input
                  id="blog-excerpt"
                  required
                  value={blogExcerpt}
                  onChange={(e) => setBlogExcerpt(e.target.value)}
                  placeholder="Concise summary for SEO & listing cards..."
                />
              </div>
              <div>
                <Label htmlFor="blog-body">Article Content (Markdown)</Label>
                <textarea
                  id="blog-body"
                  required
                  rows={5}
                  value={blogContent}
                  onChange={(e) => setBlogContent(e.target.value)}
                  className="w-full rounded-lg border border-sand-border bg-surface p-3 text-sm text-ink focus:border-saffron focus:outline-none"
                  placeholder="Write paragraphs or ## Headings..."
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={blogPublished}
                  onChange={(e) => setBlogPublished(e.target.checked)}
                  className="accent-saffron"
                />
                Publish immediately to /blog
              </label>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Save Article
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <CardTitle>Published &amp; Draft Articles</CardTitle>
            <ul className="mt-4 divide-y divide-sand text-sm">
              {blogs.map((post) => (
                <li key={post.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={post.published ? "trust" : "neutral"}>
                        {post.published ? "Published" : "Draft"}
                      </Badge>
                      <span className="text-xs text-ink-muted">{post.category}</span>
                    </div>
                    <p className="mt-1 truncate font-semibold text-ink">{post.title}</p>
                    <p className="font-mono text-[11px] text-ink-muted">/blog/{post.slug}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleToggleBlogPublish(post)}
                    >
                      {post.published ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDeleteBlog(post.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </li>
              ))}
              {blogs.length === 0 ? (
                <li className="py-6 text-center text-xs text-ink-muted">No articles yet.</li>
              ) : null}
            </ul>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardTitle>New Festival Campaign</CardTitle>
            <CardDescription className="mt-1">
              Zero-deploy campaign page with live countdown timer &amp; promo coupon.
            </CardDescription>
            <form onSubmit={(e) => void handleCreateFestival(e)} className="mt-4 space-y-3.5">
              <div>
                <Label htmlFor="fest-name">Festival Name</Label>
                <Input
                  id="fest-name"
                  required
                  value={festName}
                  onChange={(e) => setFestName(e.target.value)}
                  placeholder="Diwali Shree Mahalakshmi Anushthan"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="fest-slug">Slug</Label>
                  <Input
                    id="fest-slug"
                    value={festSlug}
                    onChange={(e) => setFestSlug(e.target.value)}
                    placeholder="diwali-lakshmi-puja"
                  />
                </div>
                <div>
                  <Label htmlFor="fest-coupon">Promo Coupon</Label>
                  <Input
                    id="fest-coupon"
                    value={festCoupon}
                    onChange={(e) => setFestCoupon(e.target.value)}
                    placeholder="FESTIVAL15"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="fest-eyebrow">Eyebrow</Label>
                  <Input
                    id="fest-eyebrow"
                    value={festEyebrow}
                    onChange={(e) => setFestEyebrow(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="fest-ends">Ends On</Label>
                  <Input
                    id="fest-ends"
                    type="date"
                    required
                    value={festEndsDate}
                    onChange={(e) => setFestEndsDate(e.target.value)}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={festPublished}
                  onChange={(e) => setFestPublished(e.target.checked)}
                  className="accent-saffron"
                />
                Publish immediately to /festivals
              </label>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Calendar className="h-4 w-4" />
                )}
                Launch Campaign
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <CardTitle>Festival Campaigns</CardTitle>
            <ul className="mt-4 divide-y divide-sand text-sm">
              {festivals.map((fest) => (
                <li key={fest.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={fest.published ? "trust" : "neutral"}>
                        {fest.published ? "Live" : "Draft"}
                      </Badge>
                      {fest.promoCouponCode ? (
                        <span className="font-mono text-xs text-saffron">
                          {fest.promoCouponCode}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 font-semibold text-ink">{fest.name}</p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      /festivals/{fest.slug} · Ends {fest.endsAt.slice(0, 10)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDeleteFestival(fest.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </li>
              ))}
              {festivals.length === 0 ? (
                <li className="py-6 text-center text-xs text-ink-muted">No campaigns yet.</li>
              ) : null}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
