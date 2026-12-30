import { getDb } from "@/db";
import { catalogCategory, catalogItem, catalogVariant } from "@/db/schema/catalog";

/**
 * Seeds commercial ASTROLOGY_REPORT offerings (including 2 approved live reports
 * and 1 unpublished draft report demonstrating the commercial readiness guard).
 */
export async function seedAstrologyReports() {
  const db = getDb();

  await db
    .insert(catalogCategory)
    .values({
      id: "cat-astrology-reports",
      slug: "astrology-reports",
      name: "Vedic Astrology Reports",
      description:
        "Prokerala-verified Janam Kundli, D1/D9/D10 divisional charts, and Vimshottari Dasha PDF reports.",
      archetype: "ASTROLOGY_REPORT",
      tag: "Instant PDF",
      sortOrder: 9,
      active: true,
    })
    .onConflictDoNothing();

  const items: Array<{
    item: typeof catalogItem.$inferInsert;
    variants: Array<typeof catalogVariant.$inferInsert>;
  }> = [
    {
      item: {
        id: "item-janam-kundli-pro",
        slug: "comprehensive-janam-kundli-d1-d9-d10-report",
        archetype: "ASTROLOGY_REPORT",
        categoryId: "cat-astrology-reports",
        title: "Comprehensive Janam Kundli & Divisional Chart Report",
        subtitle: "D1 Rashi · D9 Navamsha · D10 Dashamsha · Vimshottari Mahadasha PDF",
        shortDescription:
          "Downloadable personalized Vedic birth chart report featuring North or South Indian chart layouts, Navagraha degrees, and multi-decade Vimshottari Dasha guidance.",
        description:
          "Prepared using Lahiri Ayanamsa precision and Prokerala Vedic calculations, this comprehensive digital PDF covers your Rashi (D1), Navamsha (D9), and Dashamsha (D10) divisional charts along with planetary positions, Nakshatra Pada analysis, and Vimshottari Mahadasha timing.",
        deity: "Navagraha",
        lifeGoal: "astrology",
        basePriceInrPaise: 99900,
        basePriceUsdCents: 1900,
        hsnSacCode: "998399",
        gstRateBps: 1800,
        benefits: [
          "Complete D1 (Rashi), D9 (Navamsha) & D10 (Dashamsha) divisional breakdown",
          "Exact planetary longitudes, house placements, Nakshatra & retrograde status",
          "Multi-decade Vimshottari Mahadasha period timeline with current period highlighted",
          "Choose North Indian Diamond or South Indian Square chart style",
        ],
        inclusions: [
          "Instant branded PDF stored securely in My Vidhividhan → My Reports",
          "Private signed R2 download link accessible anytime",
          "GST Tax Invoice (INR) or Zero-Rated Export Receipt (USD)",
        ],
        faqs: [
          {
            question: "How quickly is my Astrology Report generated?",
            answer:
              "Your personalized PDF is generated automatically upon payment capture and becomes immediately available in My Vidhividhan → My Reports as well as via email.",
          },
          {
            question: "Can I choose between North Indian and South Indian chart styles?",
            answer:
              "Yes. Select North Indian (Diamond) or South Indian (Square) chart style before checkout or from your Astrological Profile.",
          },
        ],
        archetypeMeta: {
          reportType: "JANAM_KUNDLI",
          defaultChartStyle: "NORTH_INDIAN",
          divisionalCharts: ["D1", "D9", "D10"],
          pageCountEstimate: 14,
          commercialApproved: true,
        },
        metaTitle: "Comprehensive Janam Kundli & D1/D9/D10 Vedic Report | Vidhividhan",
        metaDescription:
          "Order your personalized Lahiri Ayanamsa Janam Kundli PDF with D1, D9, D10 divisional charts and Vimshottari Dasha.",
        featured: true,
        published: true,
        sortOrder: 13,
        ratingAvgX100: 495,
        reviewCount: 42,
      },
      variants: [
        {
          id: "var-janam-kundli-standard",
          itemId: "item-janam-kundli-pro",
          sku: "VV-RPT-KUNDLI-STD",
          name: "Standard Digital PDF (D1 + D9 + D10)",
          description: "Instant downloadable PDF report in North or South Indian style.",
          priceInrPaise: 99900,
          priceUsdCents: 1900,
          highlights: ["D1, D9 & D10 Charts", "Vimshottari Dasha", "Instant Private PDF"],
          isDefault: true,
          active: true,
          sortOrder: 1,
        },
        {
          id: "var-janam-kundli-remedy",
          itemId: "item-janam-kundli-pro",
          sku: "VV-RPT-KUNDLI-REM",
          name: "Kundli + Jyotish Remedy Summary",
          description:
            "Includes extended planetary remedy guidance and auspicious Puja recommendations.",
          priceInrPaise: 149900,
          priceUsdCents: 2900,
          highlights: ["Full D1/D9/D10 PDF", "Vedic Remedy Guidance", "Priority Support"],
          isDefault: false,
          active: true,
          sortOrder: 2,
        },
      ],
    },
    {
      item: {
        id: "item-career-dashamsha-report",
        slug: "career-vocation-d10-dashamsha-forecast",
        archetype: "ASTROLOGY_REPORT",
        categoryId: "cat-astrology-reports",
        title: "Career & Vocation Dashamsha (D10) Forecast",
        subtitle: "Focused professional growth, leadership timing & Dasha roadmap",
        shortDescription:
          "Deep-dive Vedic career report combining your D10 Dashamsha chart with upcoming Vimshottari Mahadasha transitions for business and profession.",
        description:
          "Designed for professionals, founders, and students navigating pivotal transitions, this report evaluates 10th-house lords, D10 Dashamsha planetary dignity, and active Dasha windows.",
        deity: "Brihaspati & Shani",
        lifeGoal: "career",
        basePriceInrPaise: 79900,
        basePriceUsdCents: 1500,
        hsnSacCode: "998399",
        gstRateBps: 1800,
        benefits: [
          "D10 Dashamsha career house evaluation",
          "Key Mahadasha transition periods for promotions & ventures",
          "Instant private PDF download in My Vidhividhan",
        ],
        inclusions: ["D1 + D10 Divisional Charts", "Planetary Positions Table", "Dasha Timeline"],
        faqs: [
          {
            question: "What birth details are required?",
            answer: "Date of birth, exact time of birth (24-hour), and place of birth.",
          },
        ],
        archetypeMeta: {
          reportType: "D1_D9_D10_CAREER",
          defaultChartStyle: "NORTH_INDIAN",
          divisionalCharts: ["D1", "D10"],
          pageCountEstimate: 10,
          commercialApproved: true,
        },
        featured: false,
        published: true,
        sortOrder: 14,
        ratingAvgX100: 490,
        reviewCount: 19,
      },
      variants: [
        {
          id: "var-career-d10-std",
          itemId: "item-career-dashamsha-report",
          sku: "VV-RPT-CAREER-D10",
          name: "Career Dashamsha PDF Edition",
          description: "Instant downloadable PDF career report.",
          priceInrPaise: 79900,
          priceUsdCents: 1500,
          highlights: ["D10 Career Focus", "Dasha Windows", "Instant Download"],
          isDefault: true,
          active: true,
          sortOrder: 1,
        },
      ],
    },
    {
      item: {
        id: "item-annual-varshaphal-draft",
        slug: "annual-varshaphal-solar-return-draft",
        archetype: "ASTROLOGY_REPORT",
        categoryId: "cat-astrology-reports",
        title: "Annual Varshaphal (Tajika Solar Return) — Draft",
        subtitle: "Pending Jyotish editorial review (not yet open for purchase)",
        shortDescription:
          "Draft commercial report template gated from checkout until approved in Admin.",
        description: "Draft report used to verify commercial approval guardrails.",
        deity: "Surya",
        lifeGoal: "astrology",
        basePriceInrPaise: 119900,
        basePriceUsdCents: 2200,
        hsnSacCode: "998399",
        gstRateBps: 1800,
        archetypeMeta: {
          reportType: "VARSHAPHAL",
          defaultChartStyle: "NORTH_INDIAN",
          commercialApproved: false,
        },
        featured: false,
        published: false,
        sortOrder: 99,
      },
      variants: [
        {
          id: "var-varshaphal-draft",
          itemId: "item-annual-varshaphal-draft",
          sku: "VV-RPT-VARSHA-DRAFT",
          name: "Draft Edition",
          priceInrPaise: 119900,
          priceUsdCents: 2200,
          isDefault: true,
          active: true,
          sortOrder: 1,
        },
      ],
    },
  ];

  for (const entry of items) {
    await db.insert(catalogItem).values(entry.item).onConflictDoNothing();
    for (const v of entry.variants) {
      await db.insert(catalogVariant).values(v).onConflictDoNothing();
    }
  }

  console.log("Seeded commercial ASTROLOGY_REPORT items (2 live + 1 gated draft).");
}

if (require.main === module) {
  seedAstrologyReports()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
