import Link from "next/link";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe,
  Languages,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Users,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CatalogArtwork } from "@/components/catalog/catalog-artwork";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import {
  buildBreadcrumbJsonLd,
  buildCatalogItemJsonLd,
  buildFaqJsonLd,
} from "@/modules/seo/json-ld";
import { PdpFaq } from "@/components/catalog/pdp-faq";
import { ReviewList } from "@/components/catalog/review-list";
import { VariantSelector } from "@/components/catalog/variant-selector";
import type { SupportedCurrency } from "@/lib/utils";
import {
  formatRating,
  getArchetypeLabel,
  getArchetypeRouteBase,
  LIFE_GOAL_LABELS,
  type CatalogItemDetail,
  type CatalogItemSummary,
} from "@/modules/catalog/catalog.types";

export interface CatalogDetailViewProps {
  item: CatalogItemDetail;
  related: CatalogItemSummary[];
  currency: SupportedCurrency;
  inrPerUsd?: number;
}

function getSectionLabel(archetype: CatalogItemDetail["archetype"]): string {
  switch (archetype) {
    case "PUJA_RITUAL":
      return "Online Poojas";
    case "CONSULTATION":
      return "Consultations";
    case "PHYSICAL_PRODUCT":
      return "Samagri Shop";
    case "ASTROLOGY_REPORT":
      return "Astrology Reports";
  }
}

export function CatalogDetailView({ item, related, currency, inrPerUsd }: CatalogDetailViewProps) {
  const sectionHref = getArchetypeRouteBase(item.archetype);
  const sectionLabel = getSectionLabel(item.archetype);
  const meta = item.archetypeMeta;

  const quickFacts: Array<{ icon: React.ReactNode; label: string; value: string }> = [];

  if (item.archetype === "PUJA_RITUAL") {
    if (meta.durationMinutes) {
      quickFacts.push({
        icon: <Clock className="h-4 w-4 text-saffron" />,
        label: "Duration",
        value: `${meta.durationMinutes} mins`,
      });
    }
    if (meta.panditCount) {
      quickFacts.push({
        icon: <Users className="h-4 w-4 text-saffron" />,
        label: "Vedic Pandits",
        value: `${meta.panditCount} ${meta.panditCount === 1 ? "Acharya" : "Acharyas"}`,
      });
    }
    if (meta.livestreamAvailable) {
      quickFacts.push({
        icon: <Video className="h-4 w-4 text-saffron" />,
        label: "Attendance",
        value: "Live / Recorded",
      });
    }
    if (meta.templeLocation) {
      quickFacts.push({
        icon: <MapPin className="h-4 w-4 text-saffron" />,
        label: "Sacred Location",
        value: meta.templeLocation,
      });
    }
  } else if (item.archetype === "CONSULTATION") {
    if (meta.consultationMode) {
      quickFacts.push({
        icon: <Video className="h-4 w-4 text-saffron" />,
        label: "Session Mode",
        value: meta.consultationMode.replace("_", " "),
      });
    }
    if (meta.durationMinutes) {
      quickFacts.push({
        icon: <Clock className="h-4 w-4 text-saffron" />,
        label: "Typical Duration",
        value: `${meta.durationMinutes} mins`,
      });
    }
    if (meta.languages && meta.languages.length > 0) {
      quickFacts.push({
        icon: <Languages className="h-4 w-4 text-saffron" />,
        label: "Languages",
        value: meta.languages.join(", "),
      });
    }
    if (meta.requiresBirthDetails) {
      quickFacts.push({
        icon: <Sparkles className="h-4 w-4 text-saffron" />,
        label: "Intake Required",
        value: "DOB, Time & Place of Birth",
      });
    } else if (meta.requiresFloorplan) {
      quickFacts.push({
        icon: <Sparkles className="h-4 w-4 text-saffron" />,
        label: "Intake Required",
        value: "Floorplan & Compass Layout",
      });
    }
  } else {
    if (meta.material) {
      quickFacts.push({
        icon: <Package className="h-4 w-4 text-saffron" />,
        label: "Material",
        value: meta.material,
      });
    }
    if (meta.origin) {
      quickFacts.push({
        icon: <MapPin className="h-4 w-4 text-saffron" />,
        label: "Origin",
        value: meta.origin,
      });
    }
    if (meta.dispatchDays) {
      quickFacts.push({
        icon: <Truck className="h-4 w-4 text-saffron" />,
        label: "Dispatch",
        value: `Ships in ${meta.dispatchDays}–${meta.dispatchDays + 1} days`,
      });
    }
    if (meta.shipsInternationally) {
      quickFacts.push({
        icon: <Globe className="h-4 w-4 text-saffron" />,
        label: "Shipping",
        value: "India & Global Delivery",
      });
    }
  }

  const itemPathname = `${sectionHref}/${item.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <JsonLdScript
        data={[
          buildCatalogItemJsonLd(item, itemPathname),
          buildFaqJsonLd(item.faqs),
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: sectionLabel, path: sectionHref },
            { name: item.title, path: itemPathname },
          ]),
        ]}
      />
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted"
      >
        <Link href="/" className="hover:text-saffron">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={sectionHref} className="hover:text-saffron">
          {sectionLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-ink">{item.title}</span>
      </nav>

      {/* Main 2-column PDP Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Content Column */}
        <div className="space-y-8 lg:col-span-7">
          <CatalogArtwork
            imageUrl={item.primaryImageUrl}
            title={item.title}
            archetype={item.archetype}
            deity={item.deity}
            categoryName={item.categoryName}
            aspectRatio="hero"
            className="rounded-2xl shadow-sm"
          />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="saffron">{getArchetypeLabel(item.archetype)}</Badge>
              <Badge variant="neutral">{item.categoryName}</Badge>
              {item.lifeGoal ? (
                <Badge variant="trust">{LIFE_GOAL_LABELS[item.lifeGoal]}</Badge>
              ) : null}
            </div>

            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {item.title}
            </h1>

            {item.subtitle ? (
              <p className="mt-2 text-base font-medium text-saffron">{item.subtitle}</p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Star className="h-4 w-4 fill-gold text-gold" />
                {formatRating(item.ratingAvgX100)}
                <span className="font-normal text-ink-muted">
                  ({item.reviewCount} verified {item.reviewCount === 1 ? "review" : "reviews"})
                </span>
              </span>
              {item.deity ? <span>Deity: {item.deity}</span> : null}
            </div>

            <p className="mt-5 text-base leading-relaxed text-ink-muted">{item.description}</p>
          </div>

          {quickFacts.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {quickFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-start gap-3 rounded-xl border border-sand-border bg-surface p-4"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-saffron-soft">
                    {fact.icon}
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      {fact.label}
                    </div>
                    <div className="mt-0.5 text-sm font-semibold capitalize text-ink">
                      {fact.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {item.benefits.length > 0 ? (
            <Card>
              <h2 className="font-serif text-xl font-bold text-ink">
                Spiritual &amp; Practical Benefits
              </h2>
              <ul className="mt-4 space-y-2.5">
                {item.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-sm text-ink-muted">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-trust" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {item.inclusions.length > 0 ? (
            <Card>
              <h2 className="font-serif text-xl font-bold text-ink">What&apos;s Included</h2>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {item.inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-2 text-sm text-ink-muted">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-saffron" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <PdpFaq faqs={item.faqs} />

          <ReviewList
            reviews={item.reviews}
            ratingAvgX100={item.ratingAvgX100}
            reviewCount={item.reviewCount}
          />
        </div>

        {/* Right Sticky Booking / Tier Selector Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
          <Card className="border-saffron/25 p-5 sm:p-6">
            <VariantSelector
              variants={item.variants}
              archetype={item.archetype}
              currency={currency}
              inrPerUsd={inrPerUsd}
              itemTitle={item.title}
            />
          </Card>

          <Card className="bg-sand/50 p-5">
            <h3 className="flex items-center gap-2 font-sans text-sm font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-teal-trust" />
              The Vidhividhan Promise
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
              <li>• Verified Vedic acharyas following authentic Shastra &amp; Mantra Vidhi</li>
              <li>• Personalized Sankalp with your family names, Gotra &amp; intention</li>
              <li>• Transparent INR (UPI / GST invoice) &amp; global USD checkout</li>
              {item.hsnSacCode ? (
                <li>
                  • Tax classification: <code>{item.hsnSacCode}</code> (
                  {(item.gstRateBps / 100).toFixed(0)}% GST in India; zero-rated USD export)
                </li>
              ) : null}
            </ul>
          </Card>
        </aside>
      </div>

      {/* Related Offerings */}
      {related.length > 0 ? (
        <section className="mt-16 border-t border-sand-border pt-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-saffron">
                Continue Exploring
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-ink">Related Offerings</h2>
            </div>
            <Link href={sectionHref} className="text-sm font-semibold text-saffron hover:underline">
              View all {sectionLabel} &rarr;
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((rel) => (
              <CatalogCard key={rel.id} item={rel} currency={currency} inrPerUsd={inrPerUsd} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
