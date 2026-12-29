import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cmsPage } from "@/db/schema";
import { getEnv } from "@/lib/env";
import type { CmsPageContent, MarketingBlock } from "./cms.types";

/**
 * Day-1 Guardrail #2 (CMS Service Boundary):
 * All storefront pages load marketing/SEO content strictly through this module.
 * - Option A (current): Reads from `commerce.cms_page` with curated fallbacks.
 * - Option E (future): Swap internals here to Payload CMS 3.0 Local API (`payload.find`)
 *   with zero changes to storefront React components.
 */

const DEFAULT_HOME_PAGE: CmsPageContent = {
  slug: "home",
  title: "Vidhividhan — Authentic Vedic Rituals, Astrology & Pooja Essentials",
  metaTitle: "Vidhividhan — Book Online Pooja, Vedic Rituals, Astrology & Vastu",
  metaDescription:
    "Authentic Vedic rituals, homams, anushthans, personalized kundali astrology, Vastu consultations, and sacred pooja samagri — delivered worldwide in INR & USD.",
  blocks: [
    {
      type: "hero",
      eyebrow: "Sacred Traditions · Modern Precision",
      heading: "Authentic Vedic Rituals, Astrology & Sacred Essentials — Wherever You Are",
      subheading:
        "Connect with verified Vedic pandits and experienced astrologers for personalized online pujas, dosh nivaran homams, Vastu consultations, and pure pooja samagri.",
      primaryCta: { label: "Explore Online Pujas", href: "#offerings" },
      secondaryCta: { label: "Book Astrology / Vastu", href: "#offerings" },
      highlights: [
        "Personalized Sankalp & Live/Recorded Rituals",
        "Seamless INR (UPI/GST) & Global USD Checkout",
        "Verified Vedic Pandits & Authentic Samagri",
      ],
    },
    {
      type: "trustBar",
      items: [
        {
          title: "Verified Vedic Purohits",
          description: "Experienced acharyas trained in traditional shastra & mantra vidhi.",
        },
        {
          title: "Personalized Sankalp",
          description: "Every ceremony includes your family names, Gotra, and sacred intention.",
        },
        {
          title: "India & Global Devotees",
          description: "Transparent INR & USD pricing with instant GST & international receipts.",
        },
        {
          title: "Authentic Pooja Samagri",
          description: "Curated sacred kits and ritual items sourced with purity.",
        },
      ],
    },
    {
      type: "categoryGrid",
      eyebrow: "Sacred Offerings",
      heading: "Guided by Ancient Wisdom for Every Life Milestone",
      subheading:
        "Choose a ceremony by life intention, consult our Jyotish & Vastu specialists, or order authentic ritual essentials.",
      items: [
        {
          slug: "online-poojas",
          title: "Online & Temple Poojas",
          subtitle:
            "Health, wealth, marriage, career & festival rituals with personalized Sankalp.",
          tag: "Most Popular",
          href: "/pujas",
        },
        {
          slug: "dosh-nivaran-homam",
          title: "Dosh Nivaran & Homams",
          subtitle: "Shani, Rahu-Ketu, Manglik, Navagraha Shanti & Vedic fire anushthans.",
          tag: "Vedic Remedies",
          href: "/pujas",
        },
        {
          slug: "astrology-kundali",
          title: "Astrology & Kundali Readings",
          subtitle: "Deep Janma Kundali analysis, planetary transit guidance & tailored remedies.",
          tag: "1-on-1 Session",
          href: "/consultations",
        },
        {
          slug: "vastu-consultation",
          title: "Vastu Shastra Guidance",
          subtitle: "Harmonize home, office & commercial layouts without structural demolition.",
          tag: "Home & Office",
          href: "/consultations",
        },
        {
          slug: "purohit-booking",
          title: "Purohit & Ceremony Booking",
          subtitle:
            "Book learned pandits for Griha Pravesh, Satyanarayan Katha & family samskaras.",
          tag: "Remote / In-Person",
          href: "/consultations",
        },
        {
          slug: "pooja-samagri-shop",
          title: "Pooja Essentials & Shop",
          subtitle: "Pure havan samagri, energized yantras, rudraksha & devotional kits.",
          tag: "Sacred Store",
          href: "/shop",
        },
      ],
    },
    {
      type: "faq",
      heading: "Frequently Asked Questions",
      items: [
        {
          question: "How do online pujas and personalized Sankalp work?",
          answer:
            "When booking a puja, you provide your name, Gotra, family members, and prayer intention. Our verified pandits recite your personalized Sankalp during the ritual and share live access or recorded highlights.",
        },
        {
          question: "Can devotees outside India book rituals in USD?",
          answer:
            "Yes. Vidhividhan automatically detects your region (INR for India, USD internationally) and supports global cards alongside Indian UPI, NetBanking, and GST-compliant invoicing.",
        },
        {
          question: "How do I prepare for an Astrology or Vastu consultation?",
          answer:
            "During checkout, you will submit your date, time, and place of birth for Jyotish readings — or upload your floorplan for Vastu reviews — directly inside your booking form.",
        },
      ],
    },
  ],
};

export async function getPageBySlug(slug: string): Promise<CmsPageContent | null> {
  const { DATABASE_URL } = getEnv();

  if (DATABASE_URL) {
    try {
      const rows = await getDb().select().from(cmsPage).where(eq(cmsPage.slug, slug)).limit(1);

      const record = rows[0];
      if (record && record.published) {
        return {
          slug: record.slug,
          title: record.title,
          metaTitle: record.metaTitle ?? record.title,
          metaDescription: record.metaDescription ?? "",
          blocks: record.blocks as MarketingBlock[],
        };
      }
    } catch {
      // Gracefully fall back to curated content if DB hasn't been seeded yet
    }
  }

  if (slug === "home") {
    return DEFAULT_HOME_PAGE;
  }

  return null;
}

export async function getHomePageContent(): Promise<CmsPageContent> {
  return (await getPageBySlug("home")) ?? DEFAULT_HOME_PAGE;
}
