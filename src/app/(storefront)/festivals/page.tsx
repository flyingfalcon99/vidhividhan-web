import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Sparkles, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listActiveCampaigns } from "@/modules/cms/cms.service";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Sacred Festival Campaigns & Seasonal Anushthans",
  description:
    "Participate in auspicious Diwali Mahalakshmi Pujas, Navratri Anushthans, Shravan Rudrabhishek, and seasonal temple rituals.",
  pathname: "/festivals",
});

export default async function FestivalsIndexPage() {
  const campaigns = await listActiveCampaigns({ includeUpcoming: true });

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <header className="rounded-3xl border border-sand-border bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] px-6 py-10 text-white sm:px-10">
        <Badge variant="saffron" className="mb-3 border-gold/40 bg-gold/15 text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          Seasonal Temple &amp; Online Anushthans
        </Badge>
        <h1 className="font-serif text-3xl font-bold text-white sm:text-5xl">
          Sacred Festival Campaigns
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-amber-50/85">
          Join auspicious collective and individual Sankalp pujas aligned to India&apos;s major
          Vedic festivals with verified pandits.
        </p>
      </header>

      {campaigns.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {campaigns.map((camp) => (
            <Card key={camp.id} className="flex flex-col justify-between overflow-hidden p-0">
              {camp.heroImageUrl ? (
                <Link
                  href={`/festivals/${camp.slug}`}
                  className="block aspect-[16/9] overflow-hidden bg-sand"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={camp.heroImageUrl}
                    alt={camp.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </Link>
              ) : null}
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="saffron">{camp.eyebrow}</Badge>
                    {camp.promoCouponCode ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-saffron-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-saffron">
                        <Tag className="h-3 w-3" />
                        {camp.promoCouponCode}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-3 font-serif text-2xl font-bold text-ink">{camp.name}</h2>
                  {camp.metaDescription ? (
                    <p className="mt-2 text-sm text-ink-muted">{camp.metaDescription}</p>
                  ) : null}
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <Calendar className="h-3.5 w-3.5 text-saffron" />
                    Window: {camp.startsAt.slice(0, 10)} → {camp.endsAt.slice(0, 10)}
                  </p>
                </div>
                <div className="mt-5 border-t border-sand-border pt-4">
                  <Link
                    href={`/festivals/${camp.slug}`}
                    className={buttonVariants({ variant: "primary", size: "sm" })}
                  >
                    Open Festival Page <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-ink">
            Upcoming Festival Campaigns Launching Soon
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Explore our year-round online pujas and homams in the meantime.
          </p>
          <div className="mt-5">
            <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "md" })}>
              Browse Online Poojas
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
