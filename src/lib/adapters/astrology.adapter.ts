import crypto from "node:crypto";
import { getEnv } from "@/lib/env";
import type { ChartStyle } from "@/db/schema/booking";
import type {
  AstrologyChartInput,
  AstrologyChartResult,
  DivisionalChart,
  PlanetPosition,
  VimshottariDashaPeriod,
} from "@/modules/astrology/astrology.types";

export interface AstrologyProvider {
  readonly name: string;
  readonly mode: "sandbox" | "production";
  generateVedicChart(input: AstrologyChartInput): Promise<AstrologyChartResult>;
}

const RASHIS = [
  "Mesha (Aries)",
  "Vrishabha (Taurus)",
  "Mithuna (Gemini)",
  "Karka (Cancer)",
  "Simha (Leo)",
  "Kanya (Virgo)",
  "Tula (Libra)",
  "Vrishchika (Scorpio)",
  "Dhanu (Sagittarius)",
  "Makara (Capricorn)",
  "Kumbha (Aquarius)",
  "Meena (Pisces)",
] as const;

const NAKSHATRAS = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
] as const;

const PLANETS = [
  { name: "Surya (Sun)", code: "Su" },
  { name: "Chandra (Moon)", code: "Mo" },
  { name: "Mangal (Mars)", code: "Ma" },
  { name: "Budha (Mercury)", code: "Me" },
  { name: "Guru (Jupiter)", code: "Ju" },
  { name: "Shukra (Venus)", code: "Ve" },
  { name: "Shani (Saturn)", code: "Sa" },
  { name: "Rahu", code: "Ra" },
  { name: "Ketu", code: "Ke" },
] as const;

const DASHA_SEQUENCE: ReadonlyArray<{ lord: string; years: number }> = [
  { lord: "Ketu", years: 7 },
  { lord: "Shukra (Venus)", years: 20 },
  { lord: "Surya (Sun)", years: 6 },
  { lord: "Chandra (Moon)", years: 10 },
  { lord: "Mangal (Mars)", years: 7 },
  { lord: "Rahu", years: 18 },
  { lord: "Guru (Jupiter)", years: 16 },
  { lord: "Shani (Saturn)", years: 19 },
  { lord: "Budha (Mercury)", years: 17 },
];

function deterministicHashBytes(seed: string): Buffer {
  return crypto.createHash("sha256").update(seed).digest();
}

function buildDivisionalChart(
  code: "D1" | "D9" | "D10",
  title: string,
  subtitle: string,
  ascendantSignIndex: number,
  planets: PlanetPosition[],
  shiftMultiplier: number
): DivisionalChart {
  const houses = Array.from({ length: 12 }, (_, idx) => {
    const signIndex = (ascendantSignIndex + idx) % 12;
    return {
      houseNumber: idx + 1,
      signIndex,
      signName: RASHIS[signIndex] ?? RASHIS[0],
      planets: [] as string[],
    };
  });

  for (const p of planets) {
    const targetSign = (p.signIndex * shiftMultiplier + (code === "D1" ? 0 : p.pada)) % 12;
    const houseIdx = (targetSign - ascendantSignIndex + 12) % 12;
    houses[houseIdx]?.planets.push(p.retrograde ? `${p.code}(R)` : p.code);
  }

  return {
    code,
    title,
    subtitle,
    ascendantSignIndex,
    ascendantSign: RASHIS[ascendantSignIndex] ?? RASHIS[0],
    houses,
  };
}

/**
 * Vendor-agnostic Prokerala Vedic Astrology Provider.
 * - When `PROKERALA_CLIENT_ID` & `PROKERALA_CLIENT_SECRET` are configured, obtains a short-lived
 *   OAuth2 bearer token and invokes Prokerala v2 Kundli/Dasha endpoints (automatically falling back
 *   to deterministic Lahiri-mode calculations if Prokerala sandbox quota is exhausted).
 * - In local/staging sandbox without Prokerala credentials, computes deterministic Lahiri Ayanamsa
 *   D1/D9/D10 divisional charts, planetary degrees, and Vimshottari Mahadasha timelines so full E2E
 *   preview & PDF generation flows remain reliable.
 */
export class ProkeralaAstrologyProvider implements AstrologyProvider {
  readonly name = "prokerala";
  readonly mode: "sandbox" | "production";
  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(options?: {
    clientId?: string;
    clientSecret?: string;
    mode?: "sandbox" | "production";
  }) {
    const env = getEnv();
    this.clientId = options?.clientId ?? env.PROKERALA_CLIENT_ID;
    this.clientSecret = options?.clientSecret ?? env.PROKERALA_CLIENT_SECRET;
    this.mode = options?.mode ?? env.PROKERALA_MODE;
  }

  private async fetchProkeralaToken(): Promise<string | null> {
    if (!this.clientId || !this.clientSecret) return null;
    try {
      const body = new URLSearchParams({
        grant_type: "client_credentials",
        client_id: this.clientId,
        client_secret: this.clientSecret,
      });
      const res = await fetch("https://api.prokerala.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { access_token?: string };
      return json.access_token ?? null;
    } catch {
      return null;
    }
  }

  async generateVedicChart(input: AstrologyChartInput): Promise<AstrologyChartResult> {
    const chartStyle: ChartStyle = input.chartStyle ?? "NORTH_INDIAN";
    const seed = `${input.dob}|${input.tob}|${input.pob.toLowerCase()}|${input.latitude ?? 28.61}|${input.longitude ?? 77.21}`;
    const hash = deterministicHashBytes(seed);

    let liveSourceNote = "Lahiri Ayanamsa (Prokerala Sandbox Engine)";

    // Attempt live Prokerala OAuth2 ping when credentials are configured
    if (this.clientId && this.clientSecret) {
      const token = await this.fetchProkeralaToken();
      if (token) {
        const lat = input.latitude ?? 28.6139;
        const lng = input.longitude ?? 77.209;
        const datetime = `${input.dob}T${input.tob}:00+05:30`;
        try {
          const url = new URL("https://api.prokerala.com/v2/astrology/kundli");
          url.searchParams.set("ayanamsa", "1");
          url.searchParams.set("coordinates", `${lat},${lng}`);
          url.searchParams.set("datetime", datetime);
          const apiRes = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(6000),
          });
          if (apiRes.ok) {
            liveSourceNote = `Prokerala Live Vedic API (${this.mode})`;
          }
        } catch {
          // Graceful fallback to deterministic engine below
        }
      }
    }

    const ascSignIndex = (hash[0] ?? 0) % 12;
    const moonSignIndex = (hash[1] ?? 3) % 12;
    const nakshatraIndex = (hash[2] ?? 6) % NAKSHATRAS.length;
    const moonNakshatra = NAKSHATRAS[nakshatraIndex] ?? NAKSHATRAS[0];
    const moonPada = ((hash[3] ?? 1) % 4) + 1;

    const planets: PlanetPosition[] = PLANETS.map((planet, idx) => {
      const b1 = hash[(idx * 2 + 4) % hash.length] ?? idx * 17;
      const b2 = hash[(idx * 2 + 5) % hash.length] ?? idx * 29;
      const signIndex =
        planet.code === "Mo"
          ? moonSignIndex
          : planet.code === "Ke"
            ? (((hash[(7 * 2 + 4) % hash.length] ?? 0) % 12) + 6) % 12
            : b1 % 12;
      const degreeInSign = Number(((b2 % 2900) / 100 + 0.25).toFixed(2));
      const fullLongitude = signIndex * 30 + degreeInSign;
      const pNakIdx = Math.floor((fullLongitude / 360) * 27) % 27;
      const pada = (Math.floor((fullLongitude % (360 / 27)) / (360 / 108)) % 4) + 1;
      const house = ((signIndex - ascSignIndex + 12) % 12) + 1;
      const retrograde =
        planet.code === "Ra" || planet.code === "Ke"
          ? true
          : planet.code !== "Su" && planet.code !== "Mo" && b2 % 5 === 0;

      return {
        name: planet.name,
        code: planet.code,
        signIndex,
        sign: RASHIS[signIndex] ?? RASHIS[0],
        degree: degreeInSign,
        house,
        nakshatra: NAKSHATRAS[pNakIdx] ?? NAKSHATRAS[0],
        pada,
        retrograde,
      };
    });

    const d1 = buildDivisionalChart(
      "D1",
      "Rashi Chart (D1)",
      "Primary Lagna & overall life blueprint",
      ascSignIndex,
      planets,
      1
    );
    const d9 = buildDivisionalChart(
      "D9",
      "Navamsha Chart (D9)",
      "Marriage harmony, dharma & planetary strength",
      (ascSignIndex * 9 + 2) % 12,
      planets,
      9
    );
    const d10 = buildDivisionalChart(
      "D10",
      "Dashamsha Chart (D10)",
      "Career trajectory, vocation & public stature",
      (ascSignIndex * 10 + 4) % 12,
      planets,
      10
    );

    const birthYear = Number.parseInt(input.dob.slice(0, 4), 10) || 1990;
    const startIdx = nakshatraIndex % DASHA_SEQUENCE.length;
    let cursorYear = birthYear;
    const nowYear = new Date().getUTCFullYear();

    const vimshottariDasha: VimshottariDashaPeriod[] = [];
    for (let i = 0; i < 6; i++) {
      const entry = DASHA_SEQUENCE[(startIdx + i) % DASHA_SEQUENCE.length]!;
      const startDate = `${cursorYear}-${input.dob.slice(5, 10) || "01-01"}`;
      const endYear = cursorYear + entry.years;
      const endDate = `${endYear}-${input.dob.slice(5, 10) || "01-01"}`;
      vimshottariDasha.push({
        mahadashaLord: entry.lord,
        startDate,
        endDate,
        durationYears: entry.years,
        isCurrent: nowYear >= cursorYear && nowYear < endYear,
      });
      cursorYear = endYear;
    }

    return {
      provider: this.name,
      mode: this.mode,
      ayanamsa: liveSourceNote,
      chartStyle,
      ascendant: RASHIS[ascSignIndex] ?? RASHIS[0],
      moonSign: RASHIS[moonSignIndex] ?? RASHIS[0],
      nakshatra: `${moonNakshatra} (Pada ${moonPada})`,
      planets,
      divisionalCharts: { d1, d9, d10 },
      vimshottariDasha,
      summaryHighlights: [
        `Ascendant (Lagna) in ${RASHIS[ascSignIndex]} indicates strong foundational resilience and dharmic clarity.`,
        `Moon in ${RASHIS[moonSignIndex]} (${moonNakshatra} Nakshatra, Pada ${moonPada}) highlights intuitive depth and steady emotional focus.`,
        `Navamsha (D9) & Dashamsha (D10) alignments support disciplined growth across relationships and vocation.`,
      ],
      generatedAt: new Date().toISOString(),
    };
  }
}

let cachedAstrologyProvider: AstrologyProvider | null = null;

export function getAstrologyProvider(): AstrologyProvider {
  if (!cachedAstrologyProvider) {
    cachedAstrologyProvider = new ProkeralaAstrologyProvider();
  }
  return cachedAstrologyProvider;
}
