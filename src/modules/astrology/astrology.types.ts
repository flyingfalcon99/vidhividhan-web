import { z } from "zod";
import {
  CHART_STYLES,
  DIGITAL_ENTITLEMENT_STATUSES,
  type BirthDetailsSnapshot,
  type ChartStyle,
  type DigitalEntitlementStatus,
} from "@/db/schema/booking";

export {
  CHART_STYLES,
  DIGITAL_ENTITLEMENT_STATUSES,
  type ChartStyle,
  type DigitalEntitlementStatus,
};

export const astrologyPreviewSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  dob: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD"),
  tob: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Time of birth must be HH:MM (24-hour)"),
  pob: z.string().trim().min(2).max(150),
  timezone: z.string().trim().min(2).max(64).default("Asia/Kolkata"),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  chartStyle: z.enum(CHART_STYLES).default("NORTH_INDIAN"),
});

export type AstrologyChartInput = z.infer<typeof astrologyPreviewSchema>;

export interface PlanetPosition {
  name: string;
  code: string;
  signIndex: number;
  sign: string;
  degree: number;
  house: number;
  nakshatra: string;
  pada: number;
  retrograde: boolean;
}

export interface DivisionalHouse {
  houseNumber: number;
  signIndex: number;
  signName: string;
  planets: string[];
}

export interface DivisionalChart {
  code: "D1" | "D9" | "D10";
  title: string;
  subtitle: string;
  ascendantSignIndex: number;
  ascendantSign: string;
  houses: DivisionalHouse[];
}

export interface VimshottariDashaPeriod {
  mahadashaLord: string;
  startDate: string;
  endDate: string;
  durationYears: number;
  isCurrent: boolean;
}

export interface AstrologyChartResult {
  provider: string;
  mode: "sandbox" | "production";
  ayanamsa: string;
  chartStyle: ChartStyle;
  ascendant: string;
  moonSign: string;
  nakshatra: string;
  planets: PlanetPosition[];
  divisionalCharts: {
    d1: DivisionalChart;
    d9: DivisionalChart;
    d10: DivisionalChart;
  };
  vimshottariDasha: VimshottariDashaPeriod[];
  summaryHighlights: string[];
  generatedAt: string;
}

export interface DigitalEntitlementDto {
  id: string;
  entitlementCode: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  reportTitle: string;
  reportType: string;
  chartStyle: ChartStyle;
  status: DigitalEntitlementStatus;
  birthInputSnapshot: BirthDetailsSnapshot | null;
  providerName: string;
  providerMode: "sandbox" | "production";
  downloadCount: number;
  lastDownloadedAt: string | null;
  generatedAt: string | null;
  createdAt: string;
}
