import { getDb } from "@/db";
import { blogPost, festivalCampaign } from "@/db/schema/cms";

export async function seedCmsContent() {
  const db = getDb();
  const now = new Date();

  const blogs: Array<typeof blogPost.$inferInsert> = [
    {
      id: "blog-significance-of-sankalp",
      slug: "significance-of-sankalp-and-gotra-in-vedic-pujas",
      title: "The Sacred Meaning of Sankalp & Gotra in Online Vedic Pujas",
      excerpt:
        "Learn why Sankalp anchors every Vedic ceremony to your name, family lineage (Gotra), and spiritual intention — and why Kashyap Gotra is traditionally invoked when lineage is unknown.",
      contentMdx: `## What is Sankalp in Vedic Tradition?

In classical Shastra, a Puja begins with **Sankalp** — a conscious, spoken spiritual resolve recited by the Acharya before invoking the presiding deity. The Sankalp establishes time (Tithi, Vaar, Nakshatra), place (Desh), and the devotee's name, Gotra, and prayer intention.

## What If You Do Not Know Your Family Gotra?

Scriptural tradition provides a compassionate and universally accepted resolution: when a devotee does not know their ancestral Gotra, the pandit invokes **Kashyap Gotra** (after Maharshi Kashyapa, revered as a progenitor of humanity). At Vidhividhan, you can simply check *"I don't know my Gotra"* during booking and our system preserves this sacred convention automatically.

## Preparing Your Mind for an Online Ritual

Even when a ceremony is performed at a sacred shrine or Vedic peeth on your behalf, lighting a brass diya at home during the Muhurat window and holding quiet gratitude aligns your household with the ritual's blessings.`,
      category: "Vedic Guides",
      tags: ["Sankalp", "Gotra", "Kashyap", "Online Pooja"],
      authorName: "Acharya Raghavendra Shastri",
      metaTitle: "Significance of Sankalp & Gotra in Online Vedic Pujas | Vidhividhan",
      metaDescription:
        "Understand how Sankalp and Gotra personalize your online Vedic ritual and why Kashyap Gotra is invoked when lineage is unknown.",
      readingTimeMin: 4,
      published: true,
      publishedAt: now,
    },
    {
      id: "blog-d1-d9-d10-kundli-guide",
      slug: "understanding-d1-rashi-d9-navamsha-d10-dashamsha-charts",
      title: "Understanding D1 (Rashi), D9 (Navamsha) & D10 (Dashamsha) in Jyotish",
      excerpt:
        "A practical introduction to Vedic divisional charts (Vargas), Lahiri Ayanamsa, and how Vimshottari Mahadasha reveals timing for marriage, career, and spiritual milestones.",
      contentMdx: `## Beyond the Sun Sign: Why Divisional Charts Matter

Vedic Jyotish uses sidereal calculations (Lahiri Ayanamsa) and divides the zodiac into specialized **Varga** charts to inspect distinct dimensions of life with clarity.

## The Three Core Charts in Every Vidhividhan Report

### 1. Rashi Chart (D1)
Your foundational Lagna chart showing overall temperament, vitality, and planetary house placements at the exact minute of birth.

### 2. Navamsha Chart (D9)
Considered the spiritual core of a horoscope, D9 refines planetary dignity and illuminates partnership harmony, dharma, and long-term resilience.

### 3. Dashamsha Chart (D10)
The specialized career and vocation chart evaluated alongside **Vimshottari Mahadasha** periods to guide professional transitions and enterprise growth.`,
      category: "Jyotish",
      tags: ["Kundli", "Navamsha", "Dashamsha", "Vimshottari Dasha"],
      authorName: "Pt. Harishchandra Joshi",
      metaTitle: "Guide to D1, D9 & D10 Vedic Divisional Charts | Vidhividhan",
      metaDescription:
        "Discover how Rashi (D1), Navamsha (D9), Dashamsha (D10), and Vimshottari Dasha work together in Vedic Astrology.",
      readingTimeMin: 5,
      published: true,
      publishedAt: now,
    },
    {
      id: "blog-diwali-mahalakshmi-vidhi",
      slug: "diwali-shree-mahalakshmi-dhanvarsha-anushthan-guide",
      title: "Diwali Shree Mahalakshmi Dhanvarsha Anushthan: Vidhi & Muhurat Guide",
      excerpt:
        "Prepare for Kartik Amavasya with authentic Mahalakshmi worship practices, Pradosh Kaal Muhurat guidance, and single-person Sankalp preparation.",
      contentMdx: `## Auspicious Timing on Kartik Amavasya

Diwali Mahalakshmi worship is traditionally centered around **Pradosh Kaal** and **Sthir Lagna** (fixed ascendant), symbolizing lasting abundance, ethical prosperity, and family harmony.

## Sacred Essentials & Offerings

Cleanse the home altar, place a brass Kalash with mango leaves and coconut, light ghee diyas, and offer fresh marigold garlands and lotus petals while listening to the Shri Suktam.`,
      category: "Festivals",
      tags: ["Diwali", "Mahalakshmi", "Muhurat", "Prosperity"],
      authorName: "Vidhividhan Acharya Desk",
      metaTitle: "Diwali Shree Mahalakshmi Anushthan Vidhi & Guide | Vidhividhan",
      metaDescription:
        "Complete festival guide for Diwali Shree Mahalakshmi Dhanvarsha Anushthan and Pradosh Kaal Muhurat.",
      readingTimeMin: 4,
      published: true,
      publishedAt: now,
    },
  ];

  for (const post of blogs) {
    await db.insert(blogPost).values(post).onConflictDoNothing();
  }

  const campaigns: Array<typeof festivalCampaign.$inferInsert> = [
    {
      id: "camp-diwali-mahalakshmi-2026",
      slug: "diwali-lakshmi-puja",
      name: "Diwali Shree Mahalakshmi Dhanvarsha Anushthan",
      eyebrow: "Diwali Special Pooja · Devbhoomi, Uttarakhand",
      startsAt: new Date("2026-10-01T00:00:00Z"),
      endsAt: new Date("2027-11-06T18:29:59Z"),
      promoCouponCode: "FESTIVAL15",
      featuredItemIds: [],
      blocks: [
        {
          type: "testimonialStrip",
          heading: "Devotee Blessings from Past Festival Anushthans",
          items: [
            {
              quote:
                "Receiving our personalized Sankalp confirmation and Prasadam on time made Diwali feel truly sacred even from California.",
              author: "Meenakshi & Vivek Kulkarni",
              location: "San Jose, USA",
              ritual: "Mahalakshmi Dhanvarsha Anushthan",
            },
            {
              quote:
                "Clear Muhurat communication, verified acharyas, and instant GST invoice for our family office puja.",
              author: "Sandeep Agarwal",
              location: "Gurugram, India",
              ritual: "Navagraha Shanti & Lakshmi Homam",
            },
            {
              quote:
                "The Kashyap Gotra guidance and serene booking flow made it effortless for my parents to participate.",
              author: "Ananya Deshmukh",
              location: "Pune, India",
              ritual: "Satyanarayan & Lakshmi Puja",
            },
          ],
        },
      ],
      metaTitle: "Diwali Shree Mahalakshmi Dhanvarsha Anushthan | Vidhividhan",
      metaDescription:
        "Book your personalized Diwali Shree Mahalakshmi Dhanvarsha Anushthan performed in Devbhoomi, Uttarakhand with verified Vedic pandits.",
      published: true,
    },
  ];

  for (const camp of campaigns) {
    await db.insert(festivalCampaign).values(camp).onConflictDoNothing();
  }

  console.log("Seeded Gyan Ganga articles (3) and Diwali Festival Campaign (1).");
}

if (require.main === module) {
  seedCmsContent()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
