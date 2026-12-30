import { getDb, getPool } from "@/db";
import {
  catalogCategory,
  catalogItem,
  catalogReview,
  catalogVariant,
  type CatalogArchetype,
  type CatalogArchetypeMeta,
  type CatalogFaqItem,
  type LifeGoal,
} from "@/db/schema/catalog";
import { getEnv } from "@/lib/env";

interface SeedCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  archetype: CatalogArchetype;
  tag: string;
  sortOrder: number;
}

interface SeedVariant {
  id: string;
  sku: string;
  name: string;
  description: string;
  priceInrPaise: number;
  priceUsdCents: number | null;
  stockQty: number | null;
  durationMinutes: number | null;
  highlights: string[];
  isDefault: boolean;
  sortOrder: number;
}

interface SeedReview {
  id: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  title: string;
  comment: string;
  verifiedBooking: boolean;
  createdAt: Date;
}

interface SeedItem {
  id: string;
  slug: string;
  archetype: CatalogArchetype;
  categoryId: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  description: string;
  deity: string | null;
  lifeGoal: LifeGoal;
  hsnSacCode: string;
  gstRateBps: number;
  weightGrams: number | null;
  stockQty: number | null;
  benefits: string[];
  inclusions: string[];
  faqs: CatalogFaqItem[];
  archetypeMeta: CatalogArchetypeMeta;
  metaTitle: string;
  metaDescription: string;
  featured: boolean;
  sortOrder: number;
  variants: SeedVariant[];
  reviews: SeedReview[];
}

const SEED_CATEGORIES: SeedCategory[] = [
  {
    id: "cat_online_poojas",
    slug: "online-poojas",
    name: "Online Poojas & Kathas",
    description:
      "Personalized Vedic rituals and sacred recitations performed by Kashi and Ujjain acharyas with your Gotra-Sankalp and live HD stream.",
    archetype: "PUJA_RITUAL",
    tag: "Live Sankalp",
    sortOrder: 1,
  },
  {
    id: "cat_dosh_nivaran_homam",
    slug: "dosh-nivaran-homam",
    name: "Dosh Nivaran & Homam",
    description:
      "Shastric fire offerings and planetary pacification rituals designed to alleviate Graha doshas and restore life balance.",
    archetype: "PUJA_RITUAL",
    tag: "Graha Shanti",
    sortOrder: 2,
  },
  {
    id: "cat_festival_anushthans",
    slug: "festival-anushthans",
    name: "Festival & Sankalp Anushthans",
    description:
      "Multi-day auspicious Vedic anushthans performed during Purnima, Ekadashi, Navratri, and sacred Muhurta windows.",
    archetype: "PUJA_RITUAL",
    tag: "Auspicious",
    sortOrder: 3,
  },
  {
    id: "cat_astrology_kundali",
    slug: "astrology-kundali",
    name: "Jyotish & Kundali Readings",
    description:
      "One-on-one Vedic astrology consultations covering Dasha timing, career transitions, marriage compatibility, and practical remedies.",
    archetype: "CONSULTATION",
    tag: "1-on-1 Video",
    sortOrder: 4,
  },
  {
    id: "cat_vastu_consultation",
    slug: "vastu-consultation",
    name: "Vastu Shastra Audits",
    description:
      "Directional energy audits for residences, offices, and commercial properties with zero-demolition corrective remedies.",
    archetype: "CONSULTATION",
    tag: "Floorplan Audit",
    sortOrder: 5,
  },
  {
    id: "cat_purohit_services",
    slug: "purohit-services",
    name: "Purohit & Samskara Booking",
    description:
      "Certified Vedic purohits for Griha Pravesh, Namakaran, Vivah, and family ceremonies at your home or hybrid online.",
    archetype: "CONSULTATION",
    tag: "Certified Pandits",
    sortOrder: 6,
  },
  {
    id: "cat_pooja_samagri_kits",
    slug: "pooja-samagri-kits",
    name: "Pooja Samagri & Brassware",
    description:
      "Temple-grade havan samagri kits and handcrafted pure brass ritual essentials packed for daily worship and festivals.",
    archetype: "PHYSICAL_PRODUCT",
    tag: "Temple Grade",
    sortOrder: 7,
  },
  {
    id: "cat_yantras_rudraksha",
    slug: "yantras-rudraksha",
    name: "Energized Yantras & Rudraksha",
    description:
      "Lab-certified Nepali Rudraksha beads and Pran-Pratishthit copper and brass yantras energized with Vedic mantras before dispatch.",
    archetype: "PHYSICAL_PRODUCT",
    tag: "Pran-Pratishthit",
    sortOrder: 8,
  },
];

const SEED_ITEMS: SeedItem[] = [
  // =========================================================================
  // PUJA_RITUAL (5 offerings)
  // =========================================================================
  {
    id: "item_satyanarayan_katha",
    slug: "satyanarayan-katha-puja",
    archetype: "PUJA_RITUAL",
    categoryId: "cat_online_poojas",
    title: "Satyanarayan Katha & Puja",
    subtitle: "Complete 5-Adhyay Skanda Purana Recitation with Kalash Sthapana",
    shortDescription:
      "Invoke Lord Vishnu's blessings for household harmony, gratitude, and steady prosperity through an authentic Satyanarayan Katha & Sankalp Puja.",
    description:
      "The Shree Satyanarayan Katha is among the most revered household rituals in Sanatana Dharma, traditionally observed on Purnima, Ekadashi, new beginnings, anniversaries, and moments of gratitude. Our Kashi-trained Vedic acharyas perform Ganapati Smaran, Kalash Sthapana, Navagraha Aavahan, Shodashopachara Archana to Lord Satyanarayan, complete recitation of all five Adhyays from the Skanda Purana, and Purnahuti Aarti in your family's name and Gotra. Families worldwide can join live via private video link and receive sacred dry prasad and Raksha Sutra.",
    deity: "Lord Vishnu",
    lifeGoal: "wealth",
    hsnSacCode: "999591",
    gstRateBps: 0,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Invites enduring peace, gratitude, and auspiciousness into the home",
      "Ideal spiritual foundation for new milestones, business launches, or family celebrations",
      "Removes subtle obstacles through Shastric Sankalp and Vishnu Sahasranama blessings",
      "Includes personalized Gotra and family member naming during the live ritual",
    ],
    inclusions: [
      "Pre-puja Muhurta selection and Sankalp briefing with the lead Acharya",
      "Complete puja samagri, Tulsi dal, Panchamrit, and fresh floral offerings",
      "Private HD livestream link plus downloadable recording of the Sankalp and Aarti",
      "Energized Raksha Sutra, Tulsi prasad, and Kumkum dispatched to Indian addresses",
    ],
    faqs: [
      {
        question: "Can family members living in different cities join the same Satyanarayan Puja?",
        answer:
          "Yes. We share a private HD Zoom/Meet link 24 hours before the Muhurta so family members across India, the US, UK, or anywhere abroad can join simultaneously and take Sankalp together.",
      },
      {
        question: "What details do I need to share after booking?",
        answer:
          "You only need the primary devotee's full name, Gotra (optional—we invoke Kashyap Gotra if unknown), family members' names, and your preferred Purnima, Ekadashi, or personal auspicious date.",
      },
      {
        question: "Is the dry prasad shipped outside India?",
        answer:
          "Sacred dry prasad dispatch within India is included in all tiers. For NRI devotees, we include digital Sankalp certification and offer international courier add-on at checkout.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 90,
      samagriIncluded: true,
      livestreamAvailable: true,
      templeLocation: "Varanasi & Prayagraj Vedic Peeth",
      panditCount: 1,
    },
    metaTitle: "Book Online Satyanarayan Katha & Puja | Verified Vedic Acharyas — Vidhividhan",
    metaDescription:
      "Perform authentic 5-Adhyay Satyanarayan Katha & Puja online with live Gotra Sankalp, complete samagri, and temple prasad delivery.",
    featured: true,
    sortOrder: 1,
    variants: [
      {
        id: "var_satyanarayan_family",
        sku: "VV-PUJA-SATYA-FAM",
        name: "Family Sankalp Puja (1 Acharya)",
        description: "Complete 5-Adhyay Katha, Shodashopachara Puja, and live HD family stream.",
        priceInrPaise: 210000,
        priceUsdCents: 2900,
        stockQty: null,
        durationMinutes: 90,
        highlights: [
          "1 Kashi-trained Vedic Acharya",
          "All 5 Adhyays of Satyanarayan Katha",
          "Live HD video participation & recording",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_satyanarayan_havan",
        sku: "VV-PUJA-SATYA-HVN",
        name: "Katha + Vishnu Havan (2 Acharyas)",
        description:
          "Full Satyanarayan Katha paired with 108 Ahuti Vedic Havan and Vishnu Sahasranama.",
        priceInrPaise: 410000,
        priceUsdCents: 5500,
        stockQty: null,
        durationMinutes: 135,
        highlights: [
          "2 Senior Vedic Acharyas",
          "108 Ahuti pure cow-ghee Havan",
          "Vishnu Sahasranama Path & Prasad Box",
        ],
        isDefault: false,
        sortOrder: 2,
      },
      {
        id: "var_satyanarayan_purnima",
        sku: "VV-PUJA-SATYA-PRN",
        name: "Purnima Maha Anushthan (3 Acharyas)",
        description:
          "Elaborate Purnima worship with Purusha Sukta Abhishek, Havan, and Brahmin Bhojan dakshina.",
        priceInrPaise: 710000,
        priceUsdCents: 9500,
        stockQty: null,
        durationMinutes: 180,
        highlights: [
          "3 Vedic Acharyas & Purusha Sukta Path",
          "Complete Havan & Purnahuti",
          "Includes Brahmin Bhojan & Gau Seva sankalp",
        ],
        isDefault: false,
        sortOrder: 3,
      },
    ],
    reviews: [
      {
        id: "rev_satyanarayan_1",
        authorName: "Ananya Deshmukh",
        authorLocation: "Pune, Maharashtra",
        rating: 5,
        title: "Felt deeply serene and unhurried",
        comment:
          "Panditji explained the meaning of each Adhyay clearly in English and Hindi so our parents and children both stayed connected throughout the 90-minute stream. The prasad box arrived neatly packed two days later.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-18T10:30:00Z"),
      },
      {
        id: "rev_satyanarayan_2",
        authorName: "Siddharth & Meera Nair",
        authorLocation: "Edison, New Jersey",
        rating: 5,
        title: "Seamless experience for our Griha anniversary",
        comment:
          "Booking from the US was effortless with clear USD pricing and EST time slot confirmation. Our extended family in Kochi joined the same call for the Sankalp and Aarti.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-04T15:45:00Z"),
      },
    ],
  },
  {
    id: "item_mahalakshmi_dhanvarsha",
    slug: "mahalakshmi-dhanvarsha-anushthan",
    archetype: "PUJA_RITUAL",
    categoryId: "cat_festival_anushthans",
    title: "Shree Mahalakshmi Dhanvarsha Anushthan",
    subtitle: "Shree Suktam, Kanakadhara Stotram & Kamal Gatta Havan",
    shortDescription:
      "Sacred Vedic wealth and abundance anushthan featuring 16-verse Shree Suktam recitation and lotus-seed Havan for financial stability.",
    description:
      "Designed for entrepreneurs, professionals, and families seeking steady financial growth and removal of cash-flow stagnation, the Shree Mahalakshmi Dhanvarsha Anushthan follows authentic Rigvedic Shree Suktam injunctions. Performed on auspicious Fridays, Akshaya Tritiya, or Purnima, our acharyas worship Goddess Mahalakshmi alongside Lord Kuber with lotus flowers, Kamal Gatta ahutis, Kanakadhara Stotram chanting, and energized Kuber-Lakshmi yantra blessings.",
    deity: "Goddess Mahalakshmi",
    lifeGoal: "wealth",
    hsnSacCode: "999591",
    gstRateBps: 0,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Invokes Goddess Mahalakshmi and Lord Kuber for sustained prosperity and debt relief",
      "Auspicious before new business ventures, fiscal quarters, or property acquisitions",
      "Harmonizes blocked wealth energies through Rigvedic Shree Suktam and Kamal Gatta Havan",
      "Includes energized Gomti Chakra and Shree Lakshmi prasad blessings",
    ],
    inclusions: [
      "Rigvedic Shree Suktam & Kanakadhara Stotram chanting by Vedic pandits",
      "Kamal Gatta, pure cow ghee, and saffron Havan offerings",
      "Live interactive Sankalp with personal & business name invocation",
      "Energized Gomti Chakra, Cowrie shell, and Kumkum prasad kit",
    ],
    faqs: [
      {
        question: "Can I include my business or company name in the Sankalp?",
        answer:
          "Yes. During checkout you can provide your family Gotra as well as your company or venture name so the Acharya invokes blessings for both personal and business prosperity.",
      },
      {
        question: "Which days are best for Mahalakshmi Dhanvarsha Anushthan?",
        answer:
          "Fridays (Shukravar), Purnima, Ekadashi, Dhanteras, and Diwali are especially auspicious. Our team confirms the best Hora window based on your timezone.",
      },
      {
        question: "Do I need to keep anything ready at home while watching live?",
        answer:
          "Lighting a simple ghee diya and placing a clean glass of water and a few flowers near your screen is enough to participate with full devotion.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 120,
      samagriIncluded: true,
      livestreamAvailable: true,
      templeLocation: "Kashi Vishwanath Corridor Shala, Varanasi",
      panditCount: 2,
    },
    metaTitle: "Shree Mahalakshmi Dhanvarsha Anushthan | Shree Suktam & Havan — Vidhividhan",
    metaDescription:
      "Book authentic Shree Mahalakshmi Dhanvarsha Anushthan with Shree Suktam chanting, Kanakadhara Stotram, and Kamal Gatta Havan.",
    featured: true,
    sortOrder: 2,
    variants: [
      {
        id: "var_mahalakshmi_shree",
        sku: "VV-PUJA-LAKSH-STD",
        name: "Shree Suktam Puja & Havan (2 Acharyas)",
        description: "16 Avartan Shree Suktam Path, Kanakadhara Stotram, and Kamal Gatta Havan.",
        priceInrPaise: 350000,
        priceUsdCents: 4500,
        stockQty: null,
        durationMinutes: 120,
        highlights: [
          "2 Senior Vedic Acharyas",
          "16 Avartan Rigvedic Shree Suktam",
          "Kamal Gatta Havan & Gomti Chakra prasad",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_mahalakshmi_kuber",
        sku: "VV-PUJA-LAKSH-KUB",
        name: "Lakshmi-Kuber Maha Anushthan (3 Acharyas)",
        description:
          "51 Avartan Shree Suktam, Kuber Mantra Japa, and energized brass Shree Yantra blessing.",
        priceInrPaise: 750000,
        priceUsdCents: 9900,
        stockQty: null,
        durationMinutes: 180,
        highlights: [
          "3 Vedic Acharyas & 51 Avartan Shree Suktam",
          "Includes Kuber Ashtalakshmi Archana",
          "Complimentary energized pocket Shree Yantra",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_mahalakshmi_1",
        authorName: "Rohan Malhotra",
        authorLocation: "Gurugram, Delhi NCR",
        rating: 5,
        title: "Authentic Sanskrit pronunciation and clear coordination",
        comment:
          "We booked the Lakshmi-Kuber Anushthan before launching our new consulting practice. The Rigvedic Shree Suktam intonation was truly goosebump-inducing and everything started right on Muhurta time.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-25T12:15:00Z"),
      },
      {
        id: "rev_mahalakshmi_2",
        authorName: "Kavita Subramanian",
        authorLocation: "Singapore",
        rating: 5,
        title: "Wonderful Diwali & Friday ritual option",
        comment:
          "Living abroad, it is rare to find acharyas who perform every step without rushing. We loved receiving the detailed Sankalp summary and HD recording.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-12T09:00:00Z"),
      },
    ],
  },
  {
    id: "item_shani_dosh_nivaran",
    slug: "shani-dosh-nivaran-puja",
    archetype: "PUJA_RITUAL",
    categoryId: "cat_dosh_nivaran_homam",
    title: "Shani Dosh Nivaran Puja",
    subtitle: "Sade Sati, Dhaiya & Shani Mahadasha Pacification Ritual",
    shortDescription:
      "Pacify Saturn afflictions, Sade Sati delays, and career friction through authentic Shani Tailabhishek, 23,000 Mantra Japa, and Shami Havan.",
    description:
      "When Saturn transits sensitive houses during Sade Sati, Dhaiya, or a challenging Shani Mahadasha, devotees often experience prolonged delays, mental fatigue, or sudden setbacks. Our Shani Dosh Nivaran Puja is performed strictly on Saturdays (Shanivar) or Shani Amavasya using black sesame (Til), mustard oil Abhishek, Shami wood samidha Havan, Dasharatha Kruta Shani Stotram, and Hanuman Chalisa Sankalp to transform karmic pressure into disciplined strength and stability.",
    deity: "Lord Shani",
    lifeGoal: "dosh-nivaran",
    hsnSacCode: "999591",
    gstRateBps: 0,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Eases delays, recurring hurdles, and emotional heaviness during Sade Sati or Dhaiya",
      "Supports steadier career momentum, legal clarity, and disciplined decision-making",
      "Includes protective Hanuman invocation traditionally paired with Shani Shanti",
      "Performs Shastric Til-Taila Daan and Shami wood Havan on your behalf",
    ],
    inclusions: [
      "Shani Tailabhishek with pure sesame oil, blue Aparajita flowers, and black til",
      "Vedic Shani Beej Mantra Japa & Dasharatha Shani Stotram recitation",
      "Shami Samidha Havan and Sankalp video clip / live stream access",
      "Black Til Daan & iron-vessel charity performed in your Gotra",
    ],
    faqs: [
      {
        question: "How do I know if I am currently under Shani Sade Sati or Dhaiya?",
        answer:
          "You can enter your birth date, time, and city in the Sankalp notes after booking—our Jyotish coordinator verifies your Saturn transit before customizing the Sankalp.",
      },
      {
        question: "Why is Hanuman worship included with Shani Puja?",
        answer:
          "According to sacred tradition, Lord Shani granted a boon that devotees who sincerely invoke Lord Hanuman alongside Shani Shanti receive swift relief from harsh karmic trials.",
      },
      {
        question: "Is it safe to watch Shani Puja live on video?",
        answer:
          "Yes, participating in the Sankalp and Dasharatha Shani Stotram via livestream is completely auspicious and recommended. You simply keep a calm, respectful posture.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 120,
      samagriIncluded: true,
      livestreamAvailable: true,
      templeLocation: "Ujjain & Kashi Navagraha Shala",
      panditCount: 2,
    },
    metaTitle: "Shani Dosh Nivaran Puja Online | Sade Sati & Dhaiya Shanti — Vidhividhan",
    metaDescription:
      "Book authentic Shani Dosh Nivaran Puja with Tailabhishek, Vedic Shani Mantra Japa, and Shami Havan for Sade Sati and Dhaiya relief.",
    featured: true,
    sortOrder: 3,
    variants: [
      {
        id: "var_shani_shanti",
        sku: "VV-PUJA-SHANI-STD",
        name: "Shani Shanti & Tailabhishek (11,000 Japa)",
        description:
          "Saturday Tailabhishek, 11,000 Shani Beej Mantra Japa, and Dasharatha Stotram.",
        priceInrPaise: 310000,
        priceUsdCents: 3900,
        stockQty: null,
        durationMinutes: 120,
        highlights: [
          "11,000 Vedic Shani Mantra Japa",
          "Tailabhishek & Black Til Daan",
          "Live Sankalp & recording shared",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_shani_maha",
        sku: "VV-PUJA-SHANI-MHA",
        name: "Complete 23,000 Japa + Shami Havan",
        description:
          "Full Shastric 23,000 mantra count by 3 Acharyas with Dashansh Shami wood Havan.",
        priceInrPaise: 610000,
        priceUsdCents: 7900,
        stockQty: null,
        durationMinutes: 210,
        highlights: [
          "Full 23,000 Shastric Shani Japa",
          "2,300 Ahuti Dashansh Shami Havan",
          "Includes Sundarkand / Hanuman Sankalp",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_shani_1",
        authorName: "Vikramaditya Joshi",
        authorLocation: "Bengaluru, Karnataka",
        rating: 5,
        title: "Structured, transparent, and deeply reassuring",
        comment:
          "During my peak Sade Sati phase, Vidhividhan coordinated the full 23,000 Japa and Dashansh Havan across 3 pandits. They sent time-stamped updates and streamed the entire Purnahuti clearly.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-29T14:20:00Z"),
      },
      {
        id: "rev_shani_2",
        authorName: "Neha Kulkarni",
        authorLocation: "London, UK",
        rating: 4,
        title: "Very authentic Shani Shanti ritual",
        comment:
          "Appreciated how Panditji took time to explain the Taila Daan and post-puja Saturday practices I can follow from London. Only wish the courier prasad reached slightly faster.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-15T18:10:00Z"),
      },
    ],
  },
  {
    id: "item_maha_mrityunjaya_dhanvantari",
    slug: "maha-mrityunjaya-dhanvantari-puja",
    archetype: "PUJA_RITUAL",
    categoryId: "cat_online_poojas",
    title: "Maha Mrityunjaya & Dhanvantari Health Puja",
    subtitle: "Rigvedic Tryambakam Japa, Rudrabhishek & Healing Havan",
    shortDescription:
      "Sacred Shiva and Lord Dhanvantari healing ritual combining Maha Mrityunjaya Mantra Japa, Rudrabhishek, and medicinal-herb Havan for vitality.",
    description:
      "Rooted in the Rigveda's Tryambakam hymn and classical Ayurvedic devotion to Lord Dhanvantari, this dual healing ritual is offered for elders, recovering family members, or anyone seeking renewed vitality, longevity, and mental peace. Our Vedic Shastris conduct Panchamrit Rudrabhishek on a sacred Narmadeshwar Shivlingam, perform precise Swara-compliant Maha Mrityunjaya Japa, and conclude with Giloy, Durva, and cow-ghee Ahutis for holistic well-being.",
    deity: "Lord Shiva",
    lifeGoal: "health",
    hsnSacCode: "999591",
    gstRateBps: 0,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Invokes Lord Shiva (Mrityunjaya) and Lord Dhanvantari for recovery and longevity",
      "Brings emotional calm and spiritual protection during stressful health chapters",
      "Can be booked on behalf of parents, elders, or hospitalized loved ones",
      "Performed with authentic Vedic Swara intonation and medicinal Samidha Havan",
    ],
    inclusions: [
      "Panchamrit & Bilva-Patra Rudrabhishek with Namakam-Chamakam",
      "Certified Maha Mrityunjaya Mantra Japa & Dhanvantari Stotram Path",
      "Durva, Giloy, and pure cow-ghee healing Havan (Dashansh Ahuti)",
      "Live Sankalp stream, energized Vibhuti, and Raksha Sutra dispatch",
    ],
    faqs: [
      {
        question: "Can I book this puja on behalf of my parents if they cannot sit for 2 hours?",
        answer:
          "Yes. You or another family member can take the Sankalp on their behalf by providing their name, Gotra, and Nakshatra. They only need to join for 5 minutes during Sankalp or Aarti if comfortable.",
      },
      {
        question: "How many pandits perform the 1.25 Lakh Maha Mrityunjaya Anushthan?",
        answer:
          "The full Sava Lakh (1,25,000) Japa Anushthan is performed over 5 days by a dedicated mandali of 5 Vedic Shastris with daily live check-ins and a grand final-day Havan.",
      },
      {
        question: "Does this replace medical treatment?",
        answer:
          "Never. Vedic healing rituals complement proper medical care by nurturing spiritual strength, faith, and calm for both the patient and caregivers.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 120,
      samagriIncluded: true,
      livestreamAvailable: true,
      templeLocation: "Kashi Rudra Peeth, Varanasi",
      panditCount: 3,
    },
    metaTitle: "Maha Mrityunjaya & Dhanvantari Health Puja | Rudrabhishek & Japa — Vidhividhan",
    metaDescription:
      "Book Maha Mrityunjaya Mantra Japa, Rudrabhishek, and Lord Dhanvantari healing Havan with verified Kashi Shastris.",
    featured: true,
    sortOrder: 4,
    variants: [
      {
        id: "var_mrityunjaya_11k",
        sku: "VV-PUJA-MMJ-11K",
        name: "11,000 Japa + Rudrabhishek (2 Acharyas)",
        description:
          "Focused 1-day healing Sankalp with Rudrabhishek, 11,000 Tryambakam Japa, and Havan.",
        priceInrPaise: 450000,
        priceUsdCents: 5900,
        stockQty: null,
        durationMinutes: 150,
        highlights: [
          "11,000 Rigvedic Maha Mrityunjaya Japa",
          "Panchamrit Rudrabhishek & Dhanvantari Path",
          "1,100 Ahuti medicinal-herb Havan",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_mrityunjaya_51k",
        sku: "VV-PUJA-MMJ-51K",
        name: "51,000 Japa Healing Anushthan (3 Acharyas)",
        description:
          "2-day intensive Anushthan with 51,000 Japa, Laghu Rudra, and Giloy-Durva Havan.",
        priceInrPaise: 1100000,
        priceUsdCents: 13900,
        stockQty: null,
        durationMinutes: 240,
        highlights: [
          "51,000 Mantra Japa across 3 Acharyas",
          "Daily live stream + complete Purnahuti",
          "Vibhuti, Rudraksha bead & Raksha Sutra prasad",
        ],
        isDefault: false,
        sortOrder: 2,
      },
      {
        id: "var_mrityunjaya_125k",
        sku: "VV-PUJA-MMJ-125K",
        name: "Sava Lakh (1,25,000) Maha Anushthan (5 Acharyas)",
        description:
          "Traditional 5-day full Sava Lakh Japa with Dashansh Havan, Tarpan, and Marjan.",
        priceInrPaise: 2500000,
        priceUsdCents: null,
        stockQty: null,
        durationMinutes: 300,
        highlights: [
          "5 Vedic Shastris over 5 consecutive days",
          "Full 1,25,000 Japa + 12,500 Havan Ahutis",
          "Includes Tarpan, Marjan & Brahmin Bhojan",
        ],
        isDefault: false,
        sortOrder: 3,
      },
    ],
    reviews: [
      {
        id: "rev_mrityunjaya_1",
        authorName: "Dr. Pradeep Menon",
        authorLocation: "Kochi, Kerala",
        rating: 5,
        title: "Immaculate Swara chanting and genuine compassion",
        comment:
          "We arranged the 51,000 Japa Anushthan during my father's post-surgery recovery. The acharyas were punctually online each day and their Rudram recitation brought immense peace to our entire household.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-01T08:40:00Z"),
      },
      {
        id: "rev_mrityunjaya_2",
        authorName: "Shruti & Aditya Verma",
        authorLocation: "Austin, Texas",
        rating: 5,
        title: "Deeply comforting for our parents back home",
        comment:
          "Both our parents in Lucknow and us in Austin joined the live Sankalp together. Every step—from Bilva offerings to the Giloy Havan—was conducted with visible devotion.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-19T16:05:00Z"),
      },
    ],
  },
  {
    id: "item_navagraha_shanti_homam",
    slug: "navagraha-shanti-homam",
    archetype: "PUJA_RITUAL",
    categoryId: "cat_dosh_nivaran_homam",
    title: "Navagraha Shanti Homam",
    subtitle: "Nine Planetary Deities Mandala Puja & 9-Samidha Vedic Fire Offering",
    shortDescription:
      "Harmonize all nine planetary influences with an authentic Navagraha Mandala Sthapana, nine sacred wood Samidha offerings, and Purnahuti.",
    description:
      "In Jyotish Shastra, the nine Grahas—Surya, Chandra, Mangal, Budh, Brihaspati, Shukra, Shani, Rahu, and Ketu—govern every phase of health, career, relationships, and fortune. Our Navagraha Shanti Homam establishes a traditional Navagraha Mandala with nine distinct colored grains and cloths, recites each planet's Vedic Sukta, and offers its prescribed sacred wood (Arka, Palash, Khadira, Apamarga, Peepal, Udumbara, Shami, Durva, and Kusha) into the consecrated Havan Kund.",
    deity: "Navagraha",
    lifeGoal: "homam",
    hsnSacCode: "999591",
    gstRateBps: 0,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Balances multiple conflicting planetary transits and Dasha periods simultaneously",
      "Recommended before marriage, relocation, new business launches, or annual birthday resets",
      "Uses all nine authentic Shastric Samidha woods and nine grain offerings",
      "Promotes clarity, emotional steadiness, and protection from sudden obstacles",
    ],
    inclusions: [
      "Navagraha Mandala Sthapana with nine colored vastras and Navadhanya",
      "Vedic Navagraha Stotram and individual Beej Mantra chanting",
      "Complete 9-Samidha Homam with pure A2 cow ghee and Purnahuti",
      "Live video access, full recording, and sacred Havan Bhasma prasad",
    ],
    faqs: [
      {
        question: "Should I book Navagraha Shanti Homam or a specific planet's puja?",
        answer:
          "If your horoscope shows multiple active afflictions (such as Rahu-Ketu axis plus Shani or Mangal) or you want an annual protective reset without a full Kundali deep-dive, Navagraha Shanti Homam covers all nine planets harmoniously.",
      },
      {
        question: "Are all nine traditional Samidha woods genuinely used?",
        answer:
          "Yes. Our Kashi Samagri team sources authentic dried Arka, Palash, Khadira, Apamarga, Peepal, Audumbara, Shami, Durva, and Kusha specifically for every Navagraha Homam.",
      },
      {
        question: "Can this Homam be performed for the whole family together?",
        answer:
          "Yes. You can book the Family Navagraha Homam tier to include up to 5 household members in the Sankalp.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 150,
      samagriIncluded: true,
      livestreamAvailable: true,
      templeLocation: "Varanasi Vedic Yajnashala",
      panditCount: 2,
    },
    metaTitle: "Navagraha Shanti Homam Online | 9-Samidha Vedic Havan — Vidhividhan",
    metaDescription:
      "Perform authentic Navagraha Shanti Homam with Navadhanya Mandala, 9-Samidha wood offerings, and Vedic acharyas.",
    featured: false,
    sortOrder: 5,
    variants: [
      {
        id: "var_navagraha_individual",
        sku: "VV-PUJA-NAVG-IND",
        name: "Individual Navagraha Homam (2 Acharyas)",
        description: "Personalized 9-planet Mandala Puja and 9-Samidha Homam for one individual.",
        priceInrPaise: 390000,
        priceUsdCents: null,
        stockQty: null,
        durationMinutes: 135,
        highlights: [
          "2 Vedic Acharyas & Navadhanya Mandala",
          "All 9 traditional Samidha woods offered",
          "Live stream + sacred Bhasma prasad",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_navagraha_family",
        sku: "VV-PUJA-NAVG-FAM",
        name: "Family Navagraha Maha Homam (3 Acharyas)",
        description:
          "Comprehensive Sankalp for up to 5 family members with extended planetary Japa and Navadhanya Daan.",
        priceInrPaise: 690000,
        priceUsdCents: 8900,
        stockQty: null,
        durationMinutes: 180,
        highlights: [
          "Up to 5 family members in Sankalp",
          "3 Acharyas & extended Navagraha Japa",
          "Includes Navadhanya Daan & prasad box",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_navagraha_1",
        authorName: "Harshvardhan Rao",
        authorLocation: "Hyderabad, Telangana",
        rating: 5,
        title: "Impressed by the authentic 9-Samidha preparation",
        comment:
          "The acharyas showed the entire Navadhanya mandala and each of the nine Samidha woods on camera before beginning the Homam. Very transparent and grounded in tradition.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-22T11:00:00Z"),
      },
      {
        id: "rev_navagraha_2",
        authorName: "Priyanka Chatterjee",
        authorLocation: "Toronto, Canada",
        rating: 5,
        title: "Great birthday reset ritual",
        comment:
          "Booked this around my Varshaphal birthday week. The timing worked nicely with Toronto morning hours and the team shared clear pronunciation prompts for the Sankalp.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-08T14:30:00Z"),
      },
    ],
  },

  // =========================================================================
  // CONSULTATION (3 offerings)
  // =========================================================================
  {
    id: "item_janma_kundali_career",
    slug: "janma-kundali-career-reading",
    archetype: "CONSULTATION",
    categoryId: "cat_astrology_kundali",
    title: "Personalized Janma Kundali & Career Reading",
    subtitle: "1-on-1 Jyotish Consultation with Senior Parashari & KP Astrologer",
    shortDescription:
      "Gain clear timing insights on career shifts, business milestones, marriage, and Dasha periods with a senior Jyotish Acharya over private video.",
    description:
      "Skip generic computer-generated horoscopes. Our senior Jyotish Acharyas—each with 15+ years of classical Parashari, Ashtakavarga, and Divisional Chart (D1, D9, D10) experience—manually analyze your Lagna, Navamsha, Dashamsha, and Vimshottari Dasha before your session. During your live 1-on-1 video or phone consultation, you receive direct answers to your toughest career, business, finance, or relationship questions alongside realistic, non-fear-based Vedic remedies.",
    deity: null,
    lifeGoal: "career",
    hsnSacCode: "999799",
    gstRateBps: 1800,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Manual pre-session analysis of Lagna (D1), Navamsha (D9), and Career Dashamsha (D10)",
      "Actionable timeline windows for job changes, promotions, business launches, or relocation",
      "Ethical, zero-fear guidance—practical mantra and lifestyle remedies without upsell pressure",
      "Includes a concise written PDF summary of key Dasha dates and remedies after the call",
    ],
    inclusions: [
      "Pre-session manual chart calculation and planetary strength review",
      "Live 1-on-1 consultation via Zoom, Google Meet, or phone in English/Hindi",
      "Interactive Q&A covering your top 3–5 life questions",
      "Post-session PDF notes with 24-month favorable transit windows",
    ],
    faqs: [
      {
        question: "What birth details are needed before the consultation?",
        answer:
          "Please share your Date of Birth, exact Time of Birth (AM/PM), and Place of Birth (city & country) along with up to 4 priority questions at least 12 hours prior to your slot.",
      },
      {
        question: "What if I do not know my exact birth time?",
        answer:
          "Choose the 60-minute Deep-Dive tier and mention approximate birth window plus 3 past milestone dates—our Acharya will use Prashna Kundali and basic birth-time rectification.",
      },
      {
        question: "Can I record the session for later reference?",
        answer:
          "Yes, you are welcome to record the audio/video for personal reference, and we also send a written summary PDF within 24 hours.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 45,
      consultationMode: "video",
      requiresBirthDetails: true,
      requiresFloorplan: false,
      languages: ["English", "Hindi", "Sanskrit"],
    },
    metaTitle: "Personalized Janma Kundali & Career Reading | Senior Jyotish Acharya — Vidhividhan",
    metaDescription:
      "Book a 1-on-1 Vedic astrology consultation with senior Parashari Jyotish Acharyas for D1/D9/D10 career, Dasha timing, and practical remedies.",
    featured: true,
    sortOrder: 6,
    variants: [
      {
        id: "var_kundali_30m",
        sku: "VV-CONS-KUND-30M",
        name: "30-Min Focused Career / Transit Reading",
        description:
          "Targeted 30-minute video session focused on 2 pressing questions and current Dasha.",
        priceInrPaise: 150000,
        priceUsdCents: 2500,
        stockQty: null,
        durationMinutes: 30,
        highlights: [
          "30-minute 1-on-1 live video/phone call",
          "D1 & D10 career & current Antardasha review",
          "Written remedy & transit key points",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_kundali_60m",
        sku: "VV-CONS-KUND-60M",
        name: "60-Min Complete Life & 5-Year Dasha Deep-Dive",
        description:
          "Comprehensive analysis covering career, wealth, relationships, health, and 5-year forecast.",
        priceInrPaise: 290000,
        priceUsdCents: 4500,
        stockQty: null,
        durationMinutes: 60,
        highlights: [
          "60-minute deep-dive with Senior Acharya",
          "Full D1, D9, D10 & Ashtakavarga assessment",
          "Detailed 5-year Dasha PDF roadmap included",
        ],
        isDefault: false,
        sortOrder: 2,
      },
      {
        id: "var_kundali_couple",
        sku: "VV-CONS-KUND-CPL",
        name: "Couple Compatibility & Marriage Timing (60 Min)",
        description:
          "Dual-chart Ashtakoota, Manglik, Navamsha synastry, and auspicious Vivah Muhurta review.",
        priceInrPaise: 350000,
        priceUsdCents: 5500,
        stockQty: null,
        durationMinutes: 60,
        highlights: [
          "Full dual-Kundali synastry beyond Gun Milan",
          "Mangal & Navamsha compatibility check",
          "Auspicious marriage timing windows",
        ],
        isDefault: false,
        sortOrder: 3,
      },
    ],
    reviews: [
      {
        id: "rev_kundali_1",
        authorName: "Arjun Krishnan",
        authorLocation: "Mumbai, Maharashtra",
        rating: 5,
        title: "Refreshingly logical and zero fear-mongering",
        comment:
          "Acharya ji had already studied my Dashamsha chart before the call began. He pinpointed the exact quarter my role transition would materialize and gave simple, grounded advice instead of pushing expensive gemstones.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-30T17:00:00Z"),
      },
      {
        id: "rev_kundali_2",
        authorName: "Divya Bhatia",
        authorLocation: "San Jose, California",
        rating: 5,
        title: "Best Jyotish consultation I have experienced",
        comment:
          "Clear English communication, thorough 5-year PDF roadmap, and thoughtful answers to both my startup timing and relocation questions. Worth every rupee and dollar.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-16T04:15:00Z"),
      },
    ],
  },
  {
    id: "item_vastu_home_office",
    slug: "vastu-shastra-home-office-audit",
    archetype: "CONSULTATION",
    categoryId: "cat_vastu_consultation",
    title: "Vastu Shastra Home & Office Audit",
    subtitle: "Directional Floorplan Mapping & Non-Structural Energy Remedies",
    shortDescription:
      "Scientific 16-zone Vastu Shastra audit of your apartment, villa, or workplace floorplan with practical zero-demolition corrections.",
    description:
      "Whether you are moving into a newly purchased apartment, renovating a family home, or optimizing a workspace for focus and financial flow, our Vastu Shastra specialists map your floorplan accurately across all 16 MahaVastu & classical Vastu Purusha Mandala zones. We inspect entrance Pada, kitchen Agni alignment, master bedroom stability, Puja room placement, and workspace seating—delivering an annotated blueprint report and live walkthrough focused strictly on practical, zero-demolition remedies.",
    deity: null,
    lifeGoal: "vastu",
    hsnSacCode: "999799",
    gstRateBps: 1800,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "16-direction compass-calibrated Vastu Purusha Mandala overlay on your exact floorplan",
      "100% zero-demolition remedies using color, elemental balancing, lighting, and placement shifts",
      "Clear room-by-room prioritization so you fix high-impact zones first",
      "Suitable for rented apartments, owned homes, studios, and commercial offices worldwide",
    ],
    inclusions: [
      "Detailed digital Vastu grid markup of your submitted floorplan",
      "45–60 minute live video walkthrough with a Senior Vastu Acharya",
      "Written Room-by-Room Remedies PDF (color palette, furniture orientation, Puja corner)",
      "14-day WhatsApp/email follow-up check after implementing adjustments",
    ],
    faqs: [
      {
        question: "What do I need to submit before my Vastu audit?",
        answer:
          "Upload or email your builder's floorplan (or a neat hand-drawn layout with dimensions) along with a smartphone compass reading taken standing at the main entrance looking out.",
      },
      {
        question: "Can Vastu corrections work in a rented apartment where I cannot break walls?",
        answer:
          "Absolutely. Over 90% of our clients live in modern apartments or rented spaces in India and abroad. Every remedy we prescribe is non-structural and renter-friendly.",
      },
      {
        question: "Can you evaluate two shortlisted properties before I sign a purchase agreement?",
        answer:
          "Yes—select the Villa / Commercial or Pre-Purchase Comparative tier and share up to two layouts for side-by-side directional scoring.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 60,
      consultationMode: "video",
      requiresBirthDetails: false,
      requiresFloorplan: true,
      languages: ["English", "Hindi"],
    },
    metaTitle: "Vastu Shastra Home & Office Audit | Zero-Demolition Vastu — Vidhividhan",
    metaDescription:
      "Get a compass-calibrated 16-zone Vastu Shastra floorplan audit for your home or office with non-structural remedies and live video review.",
    featured: true,
    sortOrder: 7,
    variants: [
      {
        id: "var_vastu_apartment",
        sku: "VV-CONS-VAST-APT",
        name: "Apartment / Flat Vastu Audit (Up to 2,500 sq ft)",
        description:
          "Complete 16-zone layout mapping, PDF remedy guide, and 45-min video walkthrough.",
        priceInrPaise: 350000,
        priceUsdCents: 4900,
        stockQty: null,
        durationMinutes: 45,
        highlights: [
          "16-zone digital floorplan overlay",
          "45-min live consultation & Q&A",
          "Zero-demolition apartment remedy PDF",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_vastu_villa_office",
        sku: "VV-CONS-VAST-COM",
        name: "Independent Villa / Office Audit (Up to 6,000 sq ft)",
        description:
          "Multi-floor residential or commercial Vastu audit including cash-flow & leadership seating.",
        priceInrPaise: 650000,
        priceUsdCents: 8900,
        stockQty: null,
        durationMinutes: 75,
        highlights: [
          "Multi-floor or office zone calibration",
          "Leadership desk, accounts & entrance Pada mapping",
          "75-min review + 14-day follow-up check",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_vastu_1",
        authorName: "Sandeep & Pallavi Agarwal",
        authorLocation: "Noida, Uttar Pradesh",
        rating: 5,
        title: "Practical, modern, and no demolition nonsense",
        comment:
          "Before finalizing our interior designer's blueprint, we booked the Apartment Vastu Audit. The marked-up PDF saved us from putting the mandir and study desk in unfavorable zones.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-21T13:10:00Z"),
      },
      {
        id: "rev_vastu_2",
        authorName: "Rituja Gokhale",
        authorLocation: "Seattle, Washington",
        rating: 5,
        title: "Worked smoothly for a US suburban floorplan",
        comment:
          "Our Acharya adapted Vastu principles intelligently for a two-story American home with an attached garage and gave simple lighting, plant, and color adjustments.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-14T20:25:00Z"),
      },
    ],
  },
  {
    id: "item_griha_pravesh_purohit",
    slug: "griha-pravesh-samskara-purohit",
    archetype: "CONSULTATION",
    categoryId: "cat_purohit_services",
    title: "Griha Pravesh & Family Samskara Purohit Booking",
    subtitle: "Vastu Shanti, Ganapati Havan & Auspicious Muhurta Ceremony Guidance",
    shortDescription:
      "Book a verified Vedic Purohit for Griha Pravesh, Namakaran, or Mundan—available for in-person ceremonies in major Indian cities or guided live hybrid sessions worldwide.",
    description:
      "Stepping into a new home or celebrating a child's Samskara deserves unhurried, Shastric precision rather than last-minute scrambling. Vidhividhan pairs your family with a background-verified, Gurukul-trained Vedic Purohit fluent in your preferred regional tradition (North Indian, Marathi, Gujarati, or South Indian). From calculating the exact Griha Pravesh Muhurta and providing a pre-packed Samagri checklist to conducting Dwar Puja, Kalash Sthapana, Vastu Purusha Shanti, and Navagraha Havan, every moment flows effortlessly.",
    deity: "Lord Ganesha",
    lifeGoal: "purohit",
    hsnSacCode: "999591",
    gstRateBps: 0,
    weightGrams: null,
    stockQty: null,
    benefits: [
      "Includes personalized Muhurta calculation based on the homeowner's Janma Nakshatra",
      "Verified Gurukul-trained Purohit matched to your language and regional Sampradaya",
      "Complete Samagri checklist provided 7 days ahead (optional doorstep Samagri add-on)",
      "Hybrid live-guided option makes authentic Griha Pravesh easy for NRI homes worldwide",
    ],
    inclusions: [
      "Pre-ceremony Muhurta & logistics consultation call with your assigned Purohit",
      "Dwar Puja, Gau-Puja sankalp, Kalash Sthapana, Ganapati & Vastu Shanti Havan",
      "Clear step-by-step English/Hindi explanation so younger family members can participate",
      "Digital ceremony Muhurta certificate & post-ceremony altar guidance",
    ],
    faqs: [
      {
        question: "Which cities support in-person Purohit visits?",
        answer:
          "In-person Purohit visits are currently available across Delhi NCR, Mumbai, Pune, Bengaluru, Hyderabad, Ahmedabad, Jaipur, Varanasi, and Chennai. For all other cities and international homes, our Live Guided Online Purohit tier works seamlessly.",
      },
      {
        question: "How does the Live Guided Online Purohit ceremony work for NRI homes?",
        answer:
          "We send you a concise local-grocery Samagri shopping list (or ship our Havan Kit) 10 days ahead. On the ceremony morning, your dedicated Purohit joins live on video and guides you step-by-step through Dwar Puja, milk boiling, and Sankalp.",
      },
      {
        question: "Can this booking also be used for Namakaran or Annaprashan?",
        answer:
          "Yes! Select your ceremony type (Griha Pravesh, Namakaran, Annaprashan, or Bhoomi Pujan) in the booking notes and we assign a specialist Purohit accordingly.",
      },
    ],
    archetypeMeta: {
      durationMinutes: 150,
      consultationMode: "hybrid",
      requiresBirthDetails: true,
      requiresFloorplan: false,
      languages: ["Hindi", "English", "Marathi", "Gujarati", "Tamil", "Kannada"],
    },
    metaTitle: "Griha Pravesh & Family Samskara Purohit Booking | Verified Pandits — Vidhividhan",
    metaDescription:
      "Book verified Gurukul-trained Purohits for Griha Pravesh, Vastu Shanti, and family Samskaras in-person across India or live guided worldwide.",
    featured: false,
    sortOrder: 8,
    variants: [
      {
        id: "var_purohit_guided_online",
        sku: "VV-CONS-PURO-ONL",
        name: "Live Guided Online Purohit (Worldwide / NRI)",
        description:
          "Dedicated Purohit guides your family live on video with custom Muhurta & Samagri checklist.",
        priceInrPaise: 410000,
        priceUsdCents: 5900,
        stockQty: null,
        durationMinutes: 120,
        highlights: [
          "Custom Muhurta + printable Samagri checklist",
          "120-min live step-by-step Purohit guidance",
          "Ideal for US, UK, Canada, UAE & non-metro India",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_purohit_in_person",
        sku: "VV-CONS-PURO-INP",
        name: "In-Person Senior Purohit (Metro India, With Samagri)",
        description:
          "1 Senior Purohit visits your residence with complete Shastric Griha Pravesh Samagri kit.",
        priceInrPaise: 850000,
        priceUsdCents: null,
        stockQty: null,
        durationMinutes: 180,
        highlights: [
          "In-person Gurukul-trained Senior Purohit",
          "All Havan & Vastu Shanti Samagri brought by us",
          "Includes Dwar Puja, Kalash & Navagraha Havan",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_purohit_1",
        authorName: "Nikhil & Swati Tiwari",
        authorLocation: "Bengaluru, Karnataka",
        rating: 5,
        title: "Zero stress on our Griha Pravesh morning",
        comment:
          "Panditji arrived 20 minutes early with every single Samagri item neatly labeled. He explained each mantra's meaning to our guests and wrapped the Havan gracefully right within the Muhurta.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-03T07:50:00Z"),
      },
      {
        id: "rev_purohit_2",
        authorName: "Manish Patel",
        authorLocation: "Frisco, Texas",
        rating: 5,
        title: "Life-saver for our new home in Texas",
        comment:
          "Finding a local pandit on short notice was impossible, so we chose the Live Guided Purohit option. Putting the iPad near our kitchen altar worked like magic—our parents were thrilled.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-18T17:40:00Z"),
      },
    ],
  },

  // =========================================================================
  // PHYSICAL_PRODUCT (4 offerings)
  // =========================================================================
  {
    id: "item_vedic_havan_samagri_kit",
    slug: "complete-vedic-havan-samagri-kit",
    archetype: "PHYSICAL_PRODUCT",
    categoryId: "cat_pooja_samagri_kits",
    title: "Complete Vedic Havan Samagri Kit",
    subtitle: "36-Ingredient Pure Temple-Grade Box with Copper-Finish Kund Option",
    shortDescription:
      "All-in-one Shastric Havan & daily pooja kit packed with 36 natural herbs, A2 cow ghee, mango wood samidha, Bhimseni camphor, and roli-moli.",
    description:
      "Curated directly with our Kashi Yajnashala acharyas, the Vidhividhan Complete Vedic Havan Samagri Kit eliminates synthetic fillers and charcoal dust found in ordinary market packets. Every box combines 36 authentic aromatic herbs—including Guggal, Nagarmotha, Jatamansi, sandalwood powder, black sesame, saffron, lotus seeds, and dried mango Samidha—alongside pure A2 Gir cow ghee, Bhimseni camphor, Janeu, and a printed Vedic Havan Vidhi booklet.",
    deity: null,
    lifeGoal: "samagri",
    hsnSacCode: "33074100",
    gstRateBps: 500,
    weightGrams: 1450,
    stockQty: 85,
    benefits: [
      "100% natural, charcoal-free herbal blend that produces clean, fragrant sacred smoke",
      "Saves hours of sourcing 30+ individual ritual ingredients before festivals or Griha Pravesh",
      "Includes illustrated step-by-step Havan Vidhi booklet in English and Hindi",
      "Moisture-sealed kraft pouches keep herbs aromatic for up to 12 months",
    ],
    inclusions: [
      "500g 36-herb Shastric Havan Samagri + 400g dried Mango Samidha sticks",
      "100ml pure A2 Bilona Cow Ghee jar & 50g pure Bhimseni Camphor",
      "Roli, Haldi, Chandan, Akshat, Kalava (Moli), Janeu, Kapur-baati & Dhoop cones",
      "Illustrated Vedic Havan & Aarti guide card",
    ],
    faqs: [
      {
        question: "How many home Havans can I perform with the Standard 36-Item Kit?",
        answer:
          "The Standard Kit comfortably supports 1 elaborate Griha Pravesh / festival Havan or 4–5 shorter Ekadashi/Purnima family Havans.",
      },
      {
        question: "Does the kit contain any artificial fragrance or sawdust?",
        answer:
          "No. Every batch is stone-cleaned and blended with authentic dried roots, resins, grains, and pure Bhimseni camphor—zero sawdust or synthetic perfume.",
      },
      {
        question: "Can this kit be shipped internationally to the USA or UK?",
        answer:
          "Yes! Our Export-Ready pack seals all dry herbal ingredients and camphor in customs-friendly airtight pouches (ghee jar is substituted with dry resin/samidha pack where dairy import rules apply).",
      },
    ],
    archetypeMeta: {
      origin: "Varanasi & Haridwar, India",
      material: "36 Natural Vedic Herbs, Mango Samidha, Pure A2 Cow Ghee",
      dimensions: "28 cm × 22 cm × 11 cm gift box",
      shipsInternationally: true,
      dispatchDays: 2,
    },
    metaTitle: "Complete Vedic Havan Samagri Kit (36 Pure Herbs) | Temple Grade — Vidhividhan",
    metaDescription:
      "Shop our 36-ingredient temple-grade Vedic Havan Samagri Kit with pure A2 cow ghee, mango samidha, and Bhimseni camphor.",
    featured: true,
    sortOrder: 9,
    variants: [
      {
        id: "var_havan_kit_standard",
        sku: "VV-PROD-HAVN-STD",
        name: "Standard 36-Item Havan Box (1.45 kg)",
        description:
          "Complete herbal samagri, mango samidha, A2 ghee, Bhimseni camphor & ritual essentials.",
        priceInrPaise: 129900,
        priceUsdCents: 2400,
        stockQty: 55,
        durationMinutes: null,
        highlights: [
          "36 pure Vedic herbs + mango wood samidha",
          "Includes 100ml A2 cow ghee & Bhimseni camphor",
          "Dispatches within 48 hours",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_havan_kit_kund",
        sku: "VV-PROD-HAVN-KND",
        name: "Deluxe Box + Pure Copper Havan Kund (2.4 kg)",
        description:
          "Everything in the Standard Box plus a 7-inch hammered pure copper Havan Kund and spoon.",
        priceInrPaise: 249900,
        priceUsdCents: 4400,
        stockQty: 30,
        durationMinutes: null,
        highlights: [
          "Includes 7-inch hammered copper Havan Kund",
          "Matching copper Achamani spoon & tongs",
          "Ready for Griha Pravesh & festival Havans",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_havan_kit_1",
        authorName: "Deepak & Anjali Saxena",
        authorLocation: "Jaipur, Rajasthan",
        rating: 5,
        title: "Fragrance filled the entire home cleanly",
        comment:
          "Unlike local packets that smell of burnt charcoal, this samagri smelled purely of guggal, sandalwood, and ghee. Every pouch was clearly labeled so even first-timers can follow easily.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-27T09:15:00Z"),
      },
      {
        id: "rev_havan_kit_2",
        authorName: "Preeti Rao",
        authorLocation: "Chennai, Tamil Nadu",
        rating: 5,
        title: "Sturdy copper kund and neat packaging",
        comment:
          "Ordered the Deluxe Box with Copper Kund for Navratri. The copper gauge is genuinely heavy and the printed Havan booklet was a thoughtful bonus.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-11T13:50:00Z"),
      },
    ],
  },
  {
    id: "item_brass_shree_yantra",
    slug: "energized-brass-shree-yantra",
    archetype: "PHYSICAL_PRODUCT",
    categoryId: "cat_yantras_rudraksha",
    title: "Energized Brass Shree Yantra (3-Inch)",
    subtitle: "3D Meru Prishtha Sacred Geometry with Vedic Pran-Pratishtha",
    shortDescription:
      "Precision-cast solid brass 3D Meru Shree Yantra energized with Shree Suktam Pran-Pratishtha by Kashi acharyas before dispatch.",
    description:
      "Revered in Sri Vidya tradition as the sovereign geometric embodiment of Goddess Mahalakshmi and cosmic harmony, the 3D Meru Shree Yantra aligns nine interlocking triangles around the central Bindu. Each Vidhividhan Shree Yantra is sand-cast in solid Moradabad temple brass with crisp, Shastra-accurate angles (zero skewed vertices) and undergoes individualized Shree Suktam Pran-Pratishtha by our Varanasi acharyas prior to dispatch.",
    deity: "Goddess Mahalakshmi",
    lifeGoal: "wealth",
    hsnSacCode: "83062990",
    gstRateBps: 1200,
    weightGrams: 520,
    stockQty: 40,
    benefits: [
      "Precision-verified 9 interlocking triangles and lotus petals faithful to classical Sri Vidya geometry",
      "Energized with Rigvedic Shree Suktam & Mahalakshmi Beej Mantras before shipping",
      "Ideal focal piece for home mandirs, founder desks, or retail cash counters",
      "Includes clear Sthapana (placement) direction card and daily 2-minute worship guide",
    ],
    inclusions: [
      "Solid cast brass 3D Meru Shree Yantra with antique temple polish",
      "Signed Pran-Pratishtha certification card from our Kashi Vedic Shala",
      "Red velvet altar cloth & sacred Kumkum-Akshat packet for installation",
      "Placement & care guide (East / North-East alignment instructions)",
    ],
    faqs: [
      {
        question: "Which direction should the Shree Yantra face at home or office?",
        answer:
          "Place the Shree Yantra in the North-East (Ishan) or East altar facing West or North so you face East/North while offering flowers or incense. Exact instructions are included in the box.",
      },
      {
        question: "Can Pran-Pratishtha be customized in my family's name?",
        answer:
          "Yes! Choose the Personalized Sankalp Pran-Pratishtha variant and enter your name and Gotra at checkout—we also send a 2-minute video clip of your Yantra's consecration.",
      },
      {
        question: "How should I clean pure brass without damaging the finish?",
        answer:
          "Gently wipe with a soft dry microfiber cloth weekly, or rinse with warm water and mild lemon/pitambari once a month on Fridays before drying thoroughly.",
      },
    ],
    archetypeMeta: {
      origin: "Moradabad Cast · Energized in Varanasi",
      material: "Solid Temple-Grade Brass (Meru 3D Geometry)",
      dimensions: "7.6 cm × 7.6 cm × 4.2 cm (3-inch base)",
      shipsInternationally: true,
      dispatchDays: 3,
    },
    metaTitle: "Energized Brass Shree Yantra (3-Inch Meru) | Pran-Pratishthit — Vidhividhan",
    metaDescription:
      "Buy precision-cast 3D Meru Brass Shree Yantra energized with Shree Suktam Pran-Pratishtha in Varanasi. Ships across India & worldwide.",
    featured: true,
    sortOrder: 10,
    variants: [
      {
        id: "var_yantra_3inch_std",
        sku: "VV-PROD-SHRY-3IN",
        name: "3-Inch Solid Brass Meru Yantra (520g)",
        description:
          "Temple-energized 3-inch Meru Shree Yantra with velvet cloth & placement guide.",
        priceInrPaise: 219900,
        priceUsdCents: 3500,
        stockQty: 26,
        durationMinutes: null,
        highlights: [
          "520g solid brass precision Meru casting",
          "Collective Shree Suktam Pran-Pratishtha",
          "Velvet altar mat & Sthapana card included",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_yantra_3inch_sankalp",
        sku: "VV-PROD-SHRY-3SN",
        name: "3-Inch Yantra + Individual Gotra Pran-Pratishtha Video",
        description:
          "Includes personalized Sankalp consecration in your name with a dedicated video clip.",
        priceInrPaise: 329900,
        priceUsdCents: 4900,
        stockQty: 14,
        durationMinutes: null,
        highlights: [
          "Individualized Gotra Sankalp consecration",
          "2-min personalized consecration video clip",
          "Includes energized Gomti Chakra pair",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_yantra_1",
        authorName: "Karanveer Singhania",
        authorLocation: "Mumbai, Maharashtra",
        rating: 5,
        title: "Remarkable geometry and solid weight",
        comment:
          "I inspected the triangles carefully—the Meru symmetry is razor-sharp and it feels genuinely weighty in hand. Receiving the consecration video with our family name was deeply special.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-02T11:25:00Z"),
      },
      {
        id: "rev_yantra_2",
        authorName: "Lakshmi Narayanan",
        authorLocation: "Dallas, Texas",
        rating: 5,
        title: "Arrived safely in the US with crisp finish",
        comment:
          "Double-boxed with foam cushioning, zero tarnish, and the included Sthapana instructions made Friday installation effortless.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-20T19:00:00Z"),
      },
    ],
  },
  {
    id: "item_nepali_rudraksha_mala",
    slug: "certified-5-mukhi-nepali-rudraksha-mala",
    archetype: "PHYSICAL_PRODUCT",
    categoryId: "cat_yantras_rudraksha",
    title: "Certified 5-Mukhi Nepali Rudraksha Mala",
    subtitle: "108+1 Lab-Tested Natural Beads (7mm) Hand-Knotted with Pure Silk",
    shortDescription:
      "Authentic lab-certified 5-Mukhi Nepali Rudraksha Japa & wear mala (108+1 beads) blessed with Shiva Panchakshari mantras.",
    description:
      "Ruled by Kalagni Rudra (Lord Shiva) and planet Brihaspati (Jupiter), the 5-Mukhi Rudraksha is universally auspicious for meditation, mantra Japa, mental steadiness, and daily spiritual grounding. Each Vidhividhan mala is crafted from hand-sorted, naturally mature 7mm Nepali beads—never dyed, lacquered, or artificially glued—hand-knotted on traditional red silk thread with a Sumeru bead and accompanied by an independent gemological authenticity certificate.",
    deity: "Lord Shiva",
    lifeGoal: "health",
    hsnSacCode: "14049090",
    gstRateBps: 500,
    weightGrams: 110,
    stockQty: 60,
    benefits: [
      "Universally safe and beneficial for all ages, genders, and zodiac signs",
      "Supports deeper focus during meditation, Pranayama, and daily mantra Japa",
      "100% genuine Nepali origin beads with clear 5 natural mukhi clefts",
      "Energized with Om Namah Shivaya and Rudra Gayatri mantras prior to dispatch",
    ],
    inclusions: [
      "108+1 certified 5-Mukhi Nepali Rudraksha Mala (7mm uniform beads)",
      "Independent ISO-accredited laboratory authenticity certificate",
      "Hand-stitched cotton Japa pouch (Gaumukhi-style drawstring bag)",
      "Rudraksha wearing, conditioning (oiling), and care instructions",
    ],
    faqs: [
      {
        question: "How do I verify that the Rudraksha beads are genuine Nepali and not Indonesian?",
        answer:
          "Each mala ships with an independent lab certificate confirming natural 5-Mukhi Elaeocarpus ganitrus structure, and the deeper, well-defined Nepali facets are visibly distinct from smoother Java beads.",
      },
      {
        question: "Can I both wear this mala and use it for Japa?",
        answer:
          "Traditionally, it is best to dedicate one mala for daily wearing and a separate mala for mantra Japa, though our hand-knotted silk construction is durable enough for either purpose.",
      },
      {
        question: "Should I remove the Rudraksha mala before showering?",
        answer:
          "Yes—avoid soap and hot chemical shampoos on natural beads. Condition the beads gently every 3–4 months with a drop of cold-pressed sesame or almond oil.",
      },
    ],
    archetypeMeta: {
      origin: "Sankhuwasabha, Nepal · Lab-Tested & Energized in India",
      material: "Natural 5-Mukhi Nepali Rudraksha (Elaeocarpus ganitrus) & Silk",
      dimensions: "108+1 beads · 7mm bead diameter · ~84 cm loop",
      shipsInternationally: true,
      dispatchDays: 2,
    },
    metaTitle: "Certified 5-Mukhi Nepali Rudraksha Mala (108+1) | Lab Tested — Vidhividhan",
    metaDescription:
      "Shop lab-certified 5-Mukhi Nepali Rudraksha Mala (108+1, 7mm beads) hand-knotted on silk and energized with Shiva mantras.",
    featured: false,
    sortOrder: 11,
    variants: [
      {
        id: "var_rudraksha_silk",
        sku: "VV-PROD-RUDR-SLK",
        name: "108+1 Silk-Knotted Mala (7mm Nepali)",
        description:
          "Classic hand-knotted red silk thread 5-Mukhi mala with lab certificate and Japa pouch.",
        priceInrPaise: 149900,
        priceUsdCents: null,
        stockQty: 38,
        durationMinutes: null,
        highlights: [
          "108+1 uniform 7mm Nepali 5-Mukhi beads",
          "Hand-knotted between every bead on pure silk",
          "Independent lab certificate & cotton pouch",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_rudraksha_silver",
        sku: "VV-PROD-RUDR-SLV",
        name: "108+1 Silver-Capped Mala (925 Sterling Caps)",
        description:
          "Premium 5-Mukhi Nepali beads individually linked with hallmarked 925 sterling silver caps.",
        priceInrPaise: 449900,
        priceUsdCents: 6900,
        stockQty: 22,
        durationMinutes: null,
        highlights: [
          "Hallmarked 925 silver capping & wire",
          "Lifetime durability for daily wearing",
          "Includes lab certificate & Rudra Abhimantran",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_rudraksha_1",
        authorName: "Ashwin Deshpande",
        authorLocation: "Nagpur, Maharashtra",
        rating: 5,
        title: "Genuine unpolished beads, great feel during Japa",
        comment:
          "You can immediately tell these are authentic Nepali beads—no artificial red dye rubbing off on fingers and the silk knots give ideal spacing during morning Gayatri Japa.",
        verifiedBooking: true,
        createdAt: new Date("2026-09-24T06:45:00Z"),
      },
      {
        id: "rev_rudraksha_2",
        authorName: "Sonia Kapoor",
        authorLocation: "Melbourne, Australia",
        rating: 5,
        title: "Silver-capped version looks timeless",
        comment:
          "Gifted the 925 silver-capped mala to my husband. The craftsmanship is super clean and having the lab certificate gave us complete confidence.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-13T10:20:00Z"),
      },
    ],
  },
  {
    id: "item_brass_pooja_thali_set",
    slug: "handcrafted-pure-brass-pooja-thali-set",
    archetype: "PHYSICAL_PRODUCT",
    categoryId: "cat_pooja_samagri_kits",
    title: "Handcrafted Pure Brass Pooja Thali Set",
    subtitle: "8-Piece Heavy-Gauge Engraved Temple Thali with Diya, Ghanti & Kalash",
    shortDescription:
      "Heirloom-quality 8-piece solid brass pooja thali handcrafted by Moradabad artisans—complete with Akhand diya, bell, kalash, and kumkum bowls.",
    description:
      "Bring timeless warmth to your home mandir with our 8-piece Handcrafted Pure Brass Pooja Thali Set. Forged from heavy-gauge lead-free solid brass (never lightweight electroplated steel), each thali is hand-etched with lotus and Om motifs by third-generation artisans in Moradabad. Presented in a rigid saffron-and-ivory keepsake box, it elevates daily Aarti, Diwali Lakshmi Puja, Raksha Bandhan, and wedding or housewarming gifting.",
    deity: null,
    lifeGoal: "samagri",
    hsnSacCode: "83062990",
    gstRateBps: 1200,
    weightGrams: 1180,
    stockQty: 35,
    benefits: [
      "Heavy-gauge 100% solid brass—retains luster for decades and resists denting",
      "Complete 8-piece ensemble ready straight out of the box for daily or festive Aarti",
      "Hand-engraved auspicious lotus motif with smooth rolled rim for comfortable grip",
      "Arrives in an elegant velvet-lined keepsake box ideal for Griha Pravesh gifting",
    ],
    inclusions: [
      "11-inch hand-engraved solid brass Pooja Thali",
      "Brass Panch-Aarti / Kamal Diya, Garuda Ghanti (bell) & Dhoop/Agarbatti holder",
      "Brass Kalash (Lota), Achamani spoon & twin Roli-Chawal katoris",
      "Premium gift box with microfiber polishing cloth",
    ],
    faqs: [
      {
        question: "Is this solid pure brass or brass-plated stainless steel?",
        answer:
          "It is 100% solid heavy-gauge pure brass weighing nearly 1.2 kg for the 11-inch set—zero steel core or thin coating.",
      },
      {
        question: "Can I add a gift note for a wedding or housewarming present?",
        answer:
          "Yes! Enter your personalized blessing message in the order notes at checkout and we include a printed linen-finish greeting card inside the box at no extra charge.",
      },
      {
        question: "Does the set include wicks and kumkum?",
        answer:
          "Yes, we include a starter pack of pure cotton phool-baati wicks and temple roli so you can light the diya the very day it arrives.",
      },
    ],
    archetypeMeta: {
      origin: "Moradabad, Uttar Pradesh, India",
      material: "100% Solid Heavy-Gauge Lead-Free Brass",
      dimensions: "28 cm (11-inch) diameter thali · 8 pieces",
      shipsInternationally: true,
      dispatchDays: 2,
    },
    metaTitle: "Handcrafted Pure Brass Pooja Thali Set (8-Piece) | Heirloom Mandir — Vidhividhan",
    metaDescription:
      "Shop our 8-piece handcrafted solid brass Pooja Thali set with diya, garuda bell, kalash, and kumkum bowls in a keepsake gift box.",
    featured: false,
    sortOrder: 12,
    variants: [
      {
        id: "var_thali_11inch",
        sku: "VV-PROD-THAL-11IN",
        name: "11-Inch 8-Piece Classic Engraved Set (1.18 kg)",
        description:
          "11-inch lotus-etched solid brass thali with diya, bell, kalash, spoon, incense stand & 2 bowls.",
        priceInrPaise: 279900,
        priceUsdCents: null,
        stockQty: 22,
        durationMinutes: null,
        highlights: [
          "1.18 kg heavy-gauge solid pure brass",
          "Complete 8-piece daily & festive mandir set",
          "Velvet-lined keepsake gifting box",
        ],
        isDefault: true,
        sortOrder: 1,
      },
      {
        id: "var_thali_13inch_royal",
        sku: "VV-PROD-THAL-13RY",
        name: "13-Inch 10-Piece Royal Heirloom Set (1.75 kg)",
        description:
          "Larger 13-inch ceremonial thali adding an Akhand Jyoti glass-chimney diya and Panchamrit bowl.",
        priceInrPaise: 429900,
        priceUsdCents: 6500,
        stockQty: 13,
        durationMinutes: null,
        highlights: [
          "1.75 kg extra-heavy heirloom brassware",
          "Includes borosilicate Akhand Jyoti diya",
          "Ideal for Diwali, weddings & Griha Pravesh gifts",
        ],
        isDefault: false,
        sortOrder: 2,
      },
    ],
    reviews: [
      {
        id: "rev_thali_1",
        authorName: "Meenakshi Iyer",
        authorLocation: "Bengaluru, Karnataka",
        rating: 5,
        title: "True heirloom weight and crisp brass bell tone",
        comment:
          "The Garuda bell has a clear, resonant temple ring and the engraving on the thali looks far more refined in person than in photos. We immediately ordered a second set for my sister's housewarming.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-05T12:00:00Z"),
      },
      {
        id: "rev_thali_2",
        authorName: "Raghavendra Sharma",
        authorLocation: "Dublin, Ireland",
        rating: 4,
        title: "Beautiful craftsmanship and gift box",
        comment:
          "Loved the Royal 13-inch set—the Akhand Jyoti glass chimney sits snugly and the brass polish is rich without looking garish.",
        verifiedBooking: true,
        createdAt: new Date("2026-10-21T15:30:00Z"),
      },
    ],
  },
];

function computeReviewStats(reviews: SeedReview[]): {
  ratingAvgX100: number;
  reviewCount: number;
} {
  if (reviews.length === 0) {
    return { ratingAvgX100: 490, reviewCount: 0 };
  }

  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  return {
    ratingAvgX100: Math.round((sum / reviews.length) * 100),
    reviewCount: reviews.length,
  };
}

export async function seedCatalog(): Promise<void> {
  const env = getEnv();
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not configured. Please set DATABASE_URL in .env.local before running db:seed."
    );
  }

  const db = getDb();
  const now = new Date();

  console.log(`Seeding ${SEED_CATEGORIES.length} catalog categories...`);
  for (const category of SEED_CATEGORIES) {
    await db
      .insert(catalogCategory)
      .values({
        id: category.id,
        slug: category.slug,
        name: category.name,
        description: category.description,
        archetype: category.archetype,
        tag: category.tag,
        sortOrder: category.sortOrder,
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: catalogCategory.id,
        set: {
          slug: category.slug,
          name: category.name,
          description: category.description,
          archetype: category.archetype,
          tag: category.tag,
          sortOrder: category.sortOrder,
          active: true,
          updatedAt: now,
        },
      });
  }

  let variantTotal = 0;
  let reviewTotal = 0;

  console.log(`Seeding ${SEED_ITEMS.length} catalog items with variants and reviews...`);
  for (const item of SEED_ITEMS) {
    const defaultVariant = item.variants.find((variant) => variant.isDefault) ?? item.variants[0];

    if (!defaultVariant) {
      throw new Error(`Catalog seed item "${item.slug}" must define at least one variant.`);
    }

    const { ratingAvgX100, reviewCount } = computeReviewStats(item.reviews);

    await db
      .insert(catalogItem)
      .values({
        id: item.id,
        slug: item.slug,
        archetype: item.archetype,
        categoryId: item.categoryId,
        title: item.title,
        subtitle: item.subtitle,
        shortDescription: item.shortDescription,
        description: item.description,
        deity: item.deity,
        lifeGoal: item.lifeGoal,
        primaryImageUrl: null,
        galleryUrls: [],
        basePriceInrPaise: defaultVariant.priceInrPaise,
        basePriceUsdCents: defaultVariant.priceUsdCents,
        hsnSacCode: item.hsnSacCode,
        gstRateBps: item.gstRateBps,
        weightGrams: item.weightGrams,
        stockQty: item.stockQty,
        benefits: item.benefits,
        inclusions: item.inclusions,
        faqs: item.faqs,
        archetypeMeta: item.archetypeMeta,
        metaTitle: item.metaTitle,
        metaDescription: item.metaDescription,
        featured: item.featured,
        published: true,
        sortOrder: item.sortOrder,
        ratingAvgX100,
        reviewCount,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: catalogItem.id,
        set: {
          slug: item.slug,
          archetype: item.archetype,
          categoryId: item.categoryId,
          title: item.title,
          subtitle: item.subtitle,
          shortDescription: item.shortDescription,
          description: item.description,
          deity: item.deity,
          lifeGoal: item.lifeGoal,
          basePriceInrPaise: defaultVariant.priceInrPaise,
          basePriceUsdCents: defaultVariant.priceUsdCents,
          hsnSacCode: item.hsnSacCode,
          gstRateBps: item.gstRateBps,
          weightGrams: item.weightGrams,
          stockQty: item.stockQty,
          benefits: item.benefits,
          inclusions: item.inclusions,
          faqs: item.faqs,
          archetypeMeta: item.archetypeMeta,
          metaTitle: item.metaTitle,
          metaDescription: item.metaDescription,
          featured: item.featured,
          published: true,
          sortOrder: item.sortOrder,
          ratingAvgX100,
          reviewCount,
          updatedAt: now,
        },
      });

    for (const variant of item.variants) {
      await db
        .insert(catalogVariant)
        .values({
          id: variant.id,
          itemId: item.id,
          sku: variant.sku,
          name: variant.name,
          description: variant.description,
          priceInrPaise: variant.priceInrPaise,
          priceUsdCents: variant.priceUsdCents,
          stockQty: variant.stockQty,
          durationMinutes: variant.durationMinutes,
          highlights: variant.highlights,
          isDefault: variant.isDefault,
          active: true,
          sortOrder: variant.sortOrder,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: catalogVariant.id,
          set: {
            itemId: item.id,
            sku: variant.sku,
            name: variant.name,
            description: variant.description,
            priceInrPaise: variant.priceInrPaise,
            priceUsdCents: variant.priceUsdCents,
            stockQty: variant.stockQty,
            durationMinutes: variant.durationMinutes,
            highlights: variant.highlights,
            isDefault: variant.isDefault,
            active: true,
            sortOrder: variant.sortOrder,
            updatedAt: now,
          },
        });
      variantTotal += 1;
    }

    for (const review of item.reviews) {
      await db
        .insert(catalogReview)
        .values({
          id: review.id,
          itemId: item.id,
          userId: null,
          authorName: review.authorName,
          authorLocation: review.authorLocation,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          verifiedBooking: review.verifiedBooking,
          published: true,
          createdAt: review.createdAt,
        })
        .onConflictDoUpdate({
          target: catalogReview.id,
          set: {
            itemId: item.id,
            authorName: review.authorName,
            authorLocation: review.authorLocation,
            rating: review.rating,
            title: review.title,
            comment: review.comment,
            verifiedBooking: review.verifiedBooking,
            published: true,
            createdAt: review.createdAt,
          },
        });
      reviewTotal += 1;
    }
  }

  console.log(
    `Catalog seed complete: ${SEED_CATEGORIES.length} categories, ${SEED_ITEMS.length} items, ${variantTotal} variants, ${reviewTotal} reviews.`
  );
}

async function main(): Promise<void> {
  try {
    await seedCatalog();
  } finally {
    await getPool().end();
  }
}

main().catch((error) => {
  console.error("Failed to seed catalog:", error);
  process.exitCode = 1;
});
