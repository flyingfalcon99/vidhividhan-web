import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, MapPin, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
      <section className="rounded-3xl border border-sand-border bg-gradient-to-br from-[#3d140c] via-[#541d11] to-[#7c2f14] px-6 py-12 text-white sm:px-10">
        <Badge variant="saffron" className="mb-3 border-gold/40 bg-gold/15 text-amber-200">
          <Compass className="h-3.5 w-3.5" />
          Coming Soon · Priority Waitlist Open
        </Badge>
        <h1 className="font-serif text-3xl font-bold text-white sm:text-5xl">
          Vidhividhan Tirth Yatra
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-50/85 sm:text-base">
          Thoughtfully curated sacred pilgrimages across India&apos;s Jyotirlingas, Shakti Peeths,
          and Devbhoomi shrines — complete with authentic Sankalp rituals and trusted local support.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account/yatras"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Submit Pilgrimage Enquiry <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/pujas"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"
          >
            Book Online Temple Poojas
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {UPCOMING_CIRCUITS.map((circuit) => (
          <Card key={circuit.name} className="p-6">
            <Badge variant="neutral">Planned Circuit</Badge>
            <h2 className="mt-3 font-serif text-lg font-bold text-ink">{circuit.name}</h2>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-saffron">
              <MapPin className="h-3.5 w-3.5" />
              {circuit.location}
            </p>
            <p className="mt-2.5 text-sm text-ink-muted">{circuit.notes}</p>
          </Card>
        ))}
      </div>

      <Card className="flex items-center gap-3 border-teal-trust/25 bg-teal-soft/60 p-5 text-sm text-ink">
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
