import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { buttonVariants } from "@/components/ui/button";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import type { HeroBlockData } from "@/modules/cms/cms.types";

export function HeroBlock({ data }: { data: HeroBlockData }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.home}
        imageAlt="Sunlit Vedic temple courtyard and sacred offerings"
        size="hero"
        eyebrow={data.eyebrow}
        eyebrowIcon={<Sparkles className="h-3.5 w-3.5" />}
        secondaryBadge="INR & Global USD"
        title={data.heading}
        description={data.subheading}
        actions={
          <>
            <Link
              href={data.primaryCta.href}
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              {data.primaryCta.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={data.secondaryCta.href}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              {data.secondaryCta.label}
            </Link>
          </>
        }
        footer={
          <ul className="flex flex-wrap gap-x-8 gap-y-2.5 text-xs font-medium text-ink sm:text-sm">
            {data.highlights.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-trust" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        }
      />
    </div>
  );
}
