import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Landmark, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Verified Temples Directory (Coming Soon)",
  description:
    "Explore partner temples across Kashi, Ujjain, Devbhoomi Uttarakhand, and Haridwar — launching after independent temple verification.",
  pathname: "/temples",
});

export default function TemplesDirectoryComingSoonPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">
      <section className="rounded-3xl border border-sand-border bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] px-6 py-12 text-white sm:px-10">
        <Badge variant="saffron" className="mb-3 border-gold/40 bg-gold/15 text-amber-200">
          <Landmark className="h-3.5 w-3.5" />
          Coming Soon · Independent Temple Verification Underway
        </Badge>
        <h1 className="font-serif text-3xl font-bold text-white sm:text-5xl">
          Verified Sacred Temples Directory
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-50/85 sm:text-base">
          In line with our commitment to authenticity — <em>Your Faith. Our Responsibility.</em> —
          our Temples Directory is onboarding partner shrines across Varanasi, Devbhoomi
          Uttarakhand, Ujjain, and Prayagraj with verified Acharya credentials before public
          listing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "md" })}>
            Book Verified Online Poojas <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/blog"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
          >
            Read Gyan Ganga Guides
          </Link>
        </div>
      </section>

      <Card className="flex items-start gap-3 p-6">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-trust" />
        <div className="text-sm text-ink-muted">
          <p className="font-semibold text-ink">Why is the Temples Directory badged Coming Soon?</p>
          <p className="mt-1">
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
