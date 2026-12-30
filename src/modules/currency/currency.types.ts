export interface FxRateSnapshot {
  baseCurrency: "USD";
  quoteCurrency: "INR";
  /** Floating-point INR per 1 USD (e.g. 85.42) */
  inrPerUsd: number;
  /** Integer scaled by 10,000 (e.g. 854200) for exact DB snapshots */
  rateScaled: number;
  provider: "frankfurter" | "exchangerate-api" | "fallback";
  fetchedAt: string;
}

export const FX_RATE_SCALE = 10_000;
export const FX_CACHE_KEY = "vv:fx:usd_inr:v1";
export const FX_CACHE_TTL_SECONDS = 60 * 60 * 6; // 6 hours

export function scaleFxRate(inrPerUsd: number): number {
  return Math.round(inrPerUsd * FX_RATE_SCALE);
}

export function unscaleFxRate(rateScaled: number): number {
  return rateScaled / FX_RATE_SCALE;
}
