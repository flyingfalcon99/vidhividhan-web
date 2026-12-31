import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, MapPin, ShieldCheck } from "lucide-react";
import { PageHeroBanner } from "@/components/shared/page-hero-banner";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PAGE_HERO_IMAGES } from "@/lib/brand-assets";
import { buildPageMetadata } from "@/modules/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Tirth Yatra — Guided Sacred Pilgrimages (Coming Soon)",
  description:
    "Curated Chardham, Kashi Vishwanath, Ujjain Mahakaleshwar, and Shakti Peeth pilgrimage itineraries with verified temple darshan & rituals.",
  pathname: "/tirth-yatra",
});

const UPCOMING_CIRCUITS = [
  {
    name: "Kashi Vishwanath & Ganga Aarti Yatra",
    location: "Varanasi, Uttar Pradesh",
    notes: "Guided Rudrabhishek Sankalp, Vishwanath Darshan & Dashashwamedh Ghat Aarti.",
  },
  {
    name: "Ujjain Mahakaleshwar & Omkareshwar Jyotirlinga",
    location: "Madhya Pradesh",
    notes: "Bhasma Aarti coordination, Mahamrityunjaya Anushthan & Shipra Snan.",
  },
  {
    name: "Devbhoomi Chardham Sacred Circuit",
    location: "Uttarakhand Himalayas",
    notes: "Family-friendly seasonal itineraries with elder care & pandit guidance.",
  },
];

export default function TirthYatraComingSoonPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
      <PageHeroBanner
        imageUrl={PAGE_HERO_IMAGES.tirthYatra}
        imageAlt="Golden sunrise over sacred Kashi river ghats"
        eyebrow="Coming Soon · Priority Waitlist Open"
        eyebrowIcon={<Compass className="h-3.5 w-3.5" />}
        secondaryBadge="Verified Pilgrimage Circuits"
        title="Vidhividhan Tirth Yatra"
        description="Thoughtfully curated sacred pilgrimages across India's Jyotirlingas, Shakti Peeths, and Devbhoomi shrines — complete with authentic Sankalp rituals and trusted local support."
        actions={
          <>
            <Link
              href="/account/yatras"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Submit Pilgrimage Enquiry <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/pujas" className={buttonVariants({ variant: "outline", size: "md" })}>
              Book Online Temple Poojas
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {UPCOMING_CIRCUITS.map((circuit) => (
          <Card key={circuit.name} className="rounded-2xl p-6">
            <Badge variant="neutral">Planned Circuit</Badge>
            <h2 className="mt-3 font-serif text-lg font-bold text-ink">{circuit.name}</h2>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-saffron">
              <MapPin className="h-3.5 w-3.5" />
              {circuit.location}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{circuit.notes}</p>
          </Card>
        ))}
      </div>

      <Card className="flex items-center gap-3 rounded-2xl border-teal-trust/25 bg-teal-soft/60 p-5 text-sm text-ink">
        <ShieldCheck className="h-5 w-5 shrink-0 text-teal-trust" />
        <span>
          Every Tirth Yatra itinerary is launched only after independent local verification and
          partner onboarding. Sign in to <strong>My Vidhividhan → My Yatras</strong> to register
          family group interest.
        </span>
      </Card>
    </div>
  );
}
