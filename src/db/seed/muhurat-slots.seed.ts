import { getDb, getPool } from "@/db";
import { muhuratSlot, type BookingArchetype } from "@/db/schema/booking";
import { catalogCategory, catalogItem, catalogVariant } from "@/db/schema/catalog";
import { getEnv } from "@/lib/env";
import { addDaysToDateString, getTodayIstDateString } from "@/modules/booking/muhurat.service";
import {
  MAHALAKSHMI_INFO_STRIP_DEFAULTS,
  MAHALAKSHMI_LEGACY_PRODUCT_ID,
  MAHALAKSHMI_PRICE_INR_PAISE,
  MAHALAKSHMI_SKU,
  MAHALAKSHMI_SLUG,
} from "@/modules/booking/ritual-rules";

interface DailySlotTemplate {
  archetype: BookingArchetype;
  startTimeIst: string;
  endTimeIst: string;
  muhuratLabel: string;
  capacity: number;
  isAuspicious: boolean;
}

const DAILY_SLOT_TEMPLATES: readonly DailySlotTemplate[] = [
  // PUJA_RITUAL auspicious daily Muhurat windows
  {
    archetype: "PUJA_RITUAL",
    startTimeIst: "06:00",
    endTimeIst: "07:30",
    muhuratLabel: "Brahma Muhurat",
    capacity: 5,
    isAuspicious: true,
  },
  {
    archetype: "PUJA_RITUAL",
    startTimeIst: "11:45",
    endTimeIst: "13:15",
    muhuratLabel: "Abhijit Muhurat",
    capacity: 5,
    isAuspicious: true,
  },
  {
    archetype: "PUJA_RITUAL",
    startTimeIst: "17:30",
    endTimeIst: "19:00",
    muhuratLabel: "Sandhya Muhurat",
    capacity: 5,
    isAuspicious: true,
  },
  // CONSULTATION daily IST slots
  {
    archetype: "CONSULTATION",
    startTimeIst: "10:00",
    endTimeIst: "11:00",
    muhuratLabel: "Morning Consultation Slot",
    capacity: 3,
    isAuspicious: true,
  },
  {
    archetype: "CONSULTATION",
    startTimeIst: "14:00",
    endTimeIst: "15:00",
    muhuratLabel: "Afternoon Consultation Slot",
    capacity: 3,
    isAuspicious: true,
  },
  {
    archetype: "CONSULTATION",
    startTimeIst: "18:30",
    endTimeIst: "19:30",
    muhuratLabel: "Evening Consultation Slot",
    capacity: 3,
    isAuspicious: true,
  },
];

function buildDeterministicSlotId(
  archetype: BookingArchetype,
  slotDate: string,
  startTimeIst: string
): string {
  const prefix = archetype === "PUJA_RITUAL" ? "puja" : "cons";
  const compactDate = slotDate.replace(/-/g, "");
  const compactTime = startTimeIst.replace(/:/g, "");
  return `slot_${prefix}_${compactDate}_${compactTime}`;
}

/**
 * Idempotently seeds 30 days of rolling IST Muhurat & Consultation slots (`onConflictDoNothing`).
 */
export async function seedMuhuratSlots(days = 30, now = new Date()): Promise<number> {
  if (!getEnv().DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed Muhurat slots.");
  }

  const db = getDb();
  const startDateIst = getTodayIstDateString(now);

  const values: Array<typeof muhuratSlot.$inferInsert> = [];
  for (let offset = 0; offset < days; offset += 1) {
    const slotDate = addDaysToDateString(startDateIst, offset);
    for (const tpl of DAILY_SLOT_TEMPLATES) {
      values.push({
        id: buildDeterministicSlotId(tpl.archetype, slotDate, tpl.startTimeIst),
        archetype: tpl.archetype,
        slotDate,
        startTimeIst: tpl.startTimeIst,
        endTimeIst: tpl.endTimeIst,
        timezone: "Asia/Kolkata",
        capacity: tpl.capacity,
        bookedCount: 0,
        isAuspicious: tpl.isAuspicious,
        muhuratLabel: tpl.muhuratLabel,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  if (values.length > 0) {
    await db
      .insert(muhuratSlot)
      .values(values)
      .onConflictDoNothing({
        target: [muhuratSlot.archetype, muhuratSlot.slotDate, muhuratSlot.startTimeIst],
      });
  }

  console.log(
    `Muhurat slots seed complete: ensured ${values.length} slots across ${days} days from ${startDateIst}.`
  );
  return values.length;
}

/**
 * Idempotently seeds the protected Diwali Special Shree Mahalakshmi Dhanvarsha Anushthan
 * (legacy WP Product ID 27512, SKU DIWALI-DHANVARSH-2026, ₹751) if not already seeded.
 */
export async function seedMahalakshmiDiwaliCatalogItem(now = new Date()): Promise<void> {
  if (!getEnv().DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed the Mahalakshmi Diwali offering.");
  }

  const db = getDb();

  await db
    .insert(catalogCategory)
    .values({
      id: "cat_festival_anushthans",
      slug: "festival-anushthans",
      name: "Festival & Sankalp Anushthans",
      description:
        "Multi-day auspicious Vedic anushthans performed during Purnima, Ekadashi, Navratri, and sacred Muhurta windows.",
      archetype: "PUJA_RITUAL",
      tag: "Auspicious",
      sortOrder: 3,
      active: true,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: catalogCategory.slug });

  await db
    .insert(catalogItem)
    .values({
      id: "item_diwali_mahalakshmi_27512",
      slug: MAHALAKSHMI_SLUG,
      archetype: "PUJA_RITUAL",
      categoryId: "cat_festival_anushthans",
      title: "Diwali Special Shree Mahalakshmi Dhanvarsha Anushthan",
      subtitle: "Single-Person Sacred Sankalp in Devbhoomi, Uttarakhand",
      shortDescription:
        "Sacred Diwali Special Shree Mahalakshmi Dhanvarsha Anushthan performed in Devbhoomi, Uttarakhand with personalized single-person Gotra Sankalp for prosperity, abundance, and well-being.",
      description:
        "Invoke the grace of Goddess Mahalakshmi on the auspicious occasion of Diwali with an authentic Rigvedic Shree Suktam & Dhanvarsha Anushthan performed by learned Vedic Acharyas in Devbhoomi, Uttarakhand. Each booking carries a dedicated individual Sankalp (with Kashyap Gotra fallback when unknown), ensuring your name, Gotra, place of birth, and current location are chanted directly during the sacred ritual.",
      deity: "Goddess Mahalakshmi",
      lifeGoal: "wealth",
      primaryImageUrl: null,
      galleryUrls: [],
      basePriceInrPaise: MAHALAKSHMI_PRICE_INR_PAISE,
      basePriceUsdCents: 1100,
      hsnSacCode: "999599",
      gstRateBps: 0,
      weightGrams: null,
      stockQty: null,
      benefits: [
        "Invokes Goddess Mahalakshmi for sustained prosperity, abundance, and financial clarity",
        "Performed on Diwali in sacred Devbhoomi, Uttarakhand by experienced Vedic Acharyas",
        "Individualized Gotra-Sankalp with full Vedic vidhi and Kashyap Gotra support",
      ],
      inclusions: [
        "Personalized Single-Person Sankalp Registration",
        "Rigvedic Shree Suktam & Kanakadhara Stotram Chanting",
        "Live Pooja Stream Link & Post-Ritual Blessings Update",
      ],
      faqs: [
        {
          question: "What if I do not know my Gotra?",
          answer:
            "As per Vedic tradition, you can select the 'I don't know my Gotra' option during Sankalp registration and our acharyas will perform your Sankalp under Kashyap Gotra.",
        },
        {
          question: "Can I book this Anushthan on behalf of a family member or friend?",
          answer:
            "Yes. Each registration is for one individual participant — simply enter their full name and select your relationship (Self, Spouse, Parent, Child, Sibling, Friend, Relative, or Someone Else).",
        },
      ],
      archetypeMeta: {
        durationMinutes: 90,
        samagriIncluded: true,
        livestreamAvailable: true,
        templeLocation: MAHALAKSHMI_INFO_STRIP_DEFAULTS.location,
        panditCount: 3,
        requiresSinglePersonSankalp: true,
        legacyProductId: MAHALAKSHMI_LEGACY_PRODUCT_ID,
        eventDateLabel: MAHALAKSHMI_INFO_STRIP_DEFAULTS.poojaDate,
        registrationClosesLabel: MAHALAKSHMI_INFO_STRIP_DEFAULTS.registrationCloses,
        participationLabel: MAHALAKSHMI_INFO_STRIP_DEFAULTS.participation,
        purposeLabel: MAHALAKSHMI_INFO_STRIP_DEFAULTS.purpose,
        orderedCategories: [...MAHALAKSHMI_INFO_STRIP_DEFAULTS.orderedCategories],
      },
      metaTitle: "Diwali Special Shree Mahalakshmi Dhanvarsha Anushthan — Vidhividhan",
      metaDescription:
        "Book your personalized single-person Sankalp for the Diwali Special Shree Mahalakshmi Dhanvarsha Anushthan in Devbhoomi, Uttarakhand (₹751).",
      featured: true,
      published: true,
      sortOrder: 0,
      ratingAvgX100: 495,
      reviewCount: 0,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: catalogItem.slug });

  await db
    .insert(catalogVariant)
    .values({
      id: "var_diwali_mahalakshmi_single",
      itemId: "item_diwali_mahalakshmi_27512",
      sku: MAHALAKSHMI_SKU,
      name: "One Individual Sankalp",
      description: "Dedicated single-person Sankalp for Diwali Special Shree Mahalakshmi Anushthan",
      priceInrPaise: MAHALAKSHMI_PRICE_INR_PAISE,
      priceUsdCents: 1100,
      stockQty: null,
      durationMinutes: 90,
      highlights: [
        "Devbhoomi, Uttarakhand",
        "One Individual Sankalp",
        "Prosperity, Abundance & Well-being",
      ],
      isDefault: true,
      active: true,
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: catalogVariant.sku });

  console.log(
    `Mahalakshmi Diwali offering ensured: ${MAHALAKSHMI_SLUG} (SKU ${MAHALAKSHMI_SKU}, ₹${MAHALAKSHMI_PRICE_INR_PAISE / 100}).`
  );
}

async function main(): Promise<void> {
  try {
    await seedMuhuratSlots(30);
    await seedMahalakshmiDiwaliCatalogItem();
  } finally {
    await getPool().end();
  }
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.replace(/\\/g, "/").endsWith("muhurat-slots.seed.ts");

if (isDirectExecution) {
  main().catch((error) => {
    console.error("Failed to seed Muhurat slots:", error);
    process.exitCode = 1;
  });
}
