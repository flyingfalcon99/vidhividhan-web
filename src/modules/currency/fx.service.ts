import { cookies } from "next/headers";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { fxRate } from "@/db/schema/commerce";
import { fetchLiveUsdInrRate } from "@/lib/adapters/fx.adapter";
import { getEnv } from "@/lib/env";
import { getCache } from "@/lib/redis";
import type { SupportedCurrency } from "@/lib/utils";
import { DEFAULT_INR_PER_USD } from "@/modules/catalog/catalog.types";
import {
  FX_CACHE_KEY,
  FX_CACHE_TTL_SECONDS,
  scaleFxRate,
  unscaleFxRate,
  type FxRateSnapshot,
} from "@/modules/currency/currency.types";

export const CURRENCY_COOKIE_NAME = "vv_currency";

function normalizeProvider(provider: string): FxRateSnapshot["provider"] {
  if (provider === "frankfurter" || provider === "exchangerate-api") {
    return provider;
  }
  return "fallback";
}

function isValidCachedSnapshot(value: unknown): value is FxRateSnapshot {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<FxRateSnapshot>;
  return (
    candidate.baseCurrency === "USD" &&
    candidate.quoteCurrency === "INR" &&
    typeof candidate.inrPerUsd === "number" &&
    Number.isFinite(candidate.inrPerUsd) &&
    candidate.inrPerUsd > 0 &&
    typeof candidate.rateScaled === "number" &&
    Number.isFinite(candidate.rateScaled) &&
    typeof candidate.fetchedAt === "string"
  );
}

function buildFallbackSnapshot(): FxRateSnapshot {
  return {
    baseCurrency: "USD",
    quoteCurrency: "INR",
    inrPerUsd: DEFAULT_INR_PER_USD,
    rateScaled: scaleFxRate(DEFAULT_INR_PER_USD),
    provider: "fallback",
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Reads the active visitor currency from the `vv_currency` cookie.
 * Defaults to INR unless explicitly set to USD.
 */
export async function getRequestCurrency(): Promise<SupportedCurrency> {
  const cookieStore = await cookies();
  return cookieStore.get(CURRENCY_COOKIE_NAME)?.value === "USD" ? "USD" : "INR";
}

/**
 * 3-tier FX lookup with zero external HTTP calls on request paths:
 * 1. Redis / memory cache (`FX_CACHE_KEY`)
 * 2. Latest persisted `commerce.fx_rate` row in PostgreSQL (and repopulate cache)
 * 3. Safe compile-time fallback (`DEFAULT_INR_PER_USD`)
 */
export async function getActiveFxRate(): Promise<FxRateSnapshot> {
  const cache = getCache();

  // Tier 1: Cache lookup
  try {
    const cached = await cache.get<FxRateSnapshot>(FX_CACHE_KEY);
    if (isValidCachedSnapshot(cached)) {
      return cached;
    }
  } catch (err) {
    console.warn("[fx.service] Cache read failed; falling through to database:", err);
  }

  // Tier 2: Database lookup
  const env = getEnv();
  if (env.DATABASE_URL) {
    try {
      const db = getDb();
      const [latest] = await db
        .select()
        .from(fxRate)
        .where(and(eq(fxRate.baseCurrency, "USD"), eq(fxRate.quoteCurrency, "INR")))
        .orderBy(desc(fxRate.fetchedAt))
        .limit(1);

      if (latest && latest.rateScaled > 0) {
        const snapshot: FxRateSnapshot = {
          baseCurrency: "USD",
          quoteCurrency: "INR",
          inrPerUsd: unscaleFxRate(latest.rateScaled),
          rateScaled: latest.rateScaled,
          provider: normalizeProvider(latest.provider),
          fetchedAt: latest.fetchedAt.toISOString(),
        };

        try {
          await cache.set(FX_CACHE_KEY, snapshot, FX_CACHE_TTL_SECONDS);
        } catch (cacheErr) {
          console.warn("[fx.service] Failed to repopulate FX cache from DB:", cacheErr);
        }

        return snapshot;
      }
    } catch (dbErr) {
      console.warn("[fx.service] Database lookup failed; using fallback FX rate:", dbErr);
    }
  }

  // Tier 3: Safe fallback
  return buildFallbackSnapshot();
}

/**
 * Fetches live USD -> INR rate from external providers, persists a historical snapshot
 * to `commerce.fx_rate` (when DATABASE_URL is configured), and updates the Redis cache.
 */
export async function syncFxRate(): Promise<FxRateSnapshot> {
  const quote = await fetchLiveUsdInrRate();
  const rateScaled = scaleFxRate(quote.inrPerUsd);
  const fetchedAt = new Date();

  const snapshot: FxRateSnapshot = {
    baseCurrency: "USD",
    quoteCurrency: "INR",
    inrPerUsd: unscaleFxRate(rateScaled),
    rateScaled,
    provider: quote.provider,
    fetchedAt: fetchedAt.toISOString(),
  };

  const env = getEnv();
  if (env.DATABASE_URL) {
    const db = getDb();
    await db.insert(fxRate).values({
      id: crypto.randomUUID(),
      baseCurrency: "USD",
      quoteCurrency: "INR",
      rateScaled,
      provider: quote.provider,
      fetchedAt,
    });
  }

  const cache = getCache();
  try {
    await cache.set(FX_CACHE_KEY, snapshot, FX_CACHE_TTL_SECONDS);
  } catch (cacheErr) {
    console.warn("[fx.service] Failed to write synced FX snapshot to cache:", cacheErr);
  }

  return snapshot;
}
