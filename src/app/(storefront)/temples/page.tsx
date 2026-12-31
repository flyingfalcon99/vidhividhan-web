import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Landmark, ShieldCheck } from "lucide-react";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Verified Temples Directory (Coming Soon)",
  description:
    "Explore partner temples across Kashi, Ujjain, Devbhoomi Uttarakhand, and Haridwar — launching after independent temple verification.",
  pathname: "/temples",
});

export default function TemplesDirectoryComingSoonPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.temples}
        imageAlt="Sunlit sacred Indian temple courtyard"
        eyebrow="Coming Soon · Independent Temple Verification"
        eyebrowIcon={<Landmark className="h-3.5 w-3.5" />}
        secondaryBadge="Partner Shrines Onboarding"
        title="Verified Sacred Temples Directory"
        description={
          <>
            In line with our commitment to authenticity — <em>Your Faith. Our Responsibility.</em> —
            our Temples Directory is onboarding partner shrines across Varanasi, Devbhoomi
            Uttarakhand, Ujjain, and Prayagraj with verified Acharya credentials before public
            listing.
          </>
        }
        actions={
          <>
            <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "md" })}>
              Book Verified Online Poojas <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/blog" className={buttonVariants({ variant: "outline", size: "md" })}>
              Read Gyan Ganga Guides
            </Link>
          </>
        }
      />

      <Card className="flex items-start gap-3 rounded-2xl p-6">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-trust" />
        <div className="text-sm text-ink-muted">
          <p className="font-semibold text-ink">Why is the Temples Directory badged Coming Soon?</p>
          <p className="mt-1 leading-relaxed">
            We only publish direct temple offerings once formal shrine verification, Sankalp video
            fulfillment protocols, and Prasadam dispatch standards are signed off. Meanwhile, all
            listed rituals under <strong>Pooja Services</strong> are live and performed by verified
            Vedic pandits.
          </p>
        </div>
      </Card>
    </div>
  );
}
