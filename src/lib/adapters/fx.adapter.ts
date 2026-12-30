import { getEnv } from "@/lib/env";

export type LiveFxProvider = "frankfurter" | "exchangerate-api";

export interface LiveFxQuote {
  inrPerUsd: number;
  provider: LiveFxProvider;
}

const FX_FETCH_TIMEOUT_MS = 5_000;
const MIN_VALID_INR_PER_USD = 50;
const MAX_VALID_INR_PER_USD = 200;

function assertValidUsdInrRate(rate: unknown, source: string): number {
  if (
    typeof rate !== "number" ||
    !Number.isFinite(rate) ||
    rate <= MIN_VALID_INR_PER_USD ||
    rate >= MAX_VALID_INR_PER_USD
  ) {
    throw new Error(
      `FX provider "${source}" returned an out-of-bounds USD/INR rate: ${String(rate)}`
    );
  }
  return rate;
}

async function fetchFromFrankfurter(): Promise<LiveFxQuote> {
  const response = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(FX_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Frankfurter responded with HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    rates?: { INR?: unknown };
  };

  const inrPerUsd = assertValidUsdInrRate(data?.rates?.INR, "frankfurter");
  return { inrPerUsd, provider: "frankfurter" };
}

async function fetchFromExchangeRateApi(): Promise<LiveFxQuote> {
  const env = getEnv();
  const apiKey = env.EXCHANGERATE_API_KEY.trim();

  if (apiKey) {
    const response = await fetch(
      `https://v6.exchangerate-api.com/v6/${encodeURIComponent(apiKey)}/pair/USD/INR`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(FX_FETCH_TIMEOUT_MS),
      }
    );

    if (!response.ok) {
      throw new Error(`ExchangeRate-API (authenticated) responded with HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      result?: string;
      conversion_rate?: unknown;
    };

    if (data?.result && data.result !== "success") {
      throw new Error(`ExchangeRate-API (authenticated) returned result=${data.result}`);
    }

    const inrPerUsd = assertValidUsdInrRate(data?.conversion_rate, "exchangerate-api");
    return { inrPerUsd, provider: "exchangerate-api" };
  }

  const response = await fetch("https://open.er-api.com/v6/latest/USD", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(FX_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`ExchangeRate-API (open) responded with HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    result?: string;
    rates?: { INR?: unknown };
  };

  if (data?.result && data.result !== "success") {
    throw new Error(`ExchangeRate-API (open) returned result=${data.result}`);
  }

  const inrPerUsd = assertValidUsdInrRate(data?.rates?.INR, "exchangerate-api");
  return { inrPerUsd, provider: "exchangerate-api" };
}

/**
 * Vendor-agnostic USD -> INR live FX fetcher.
 * Primary: Frankfurter (ECB reference rates, zero API key).
 * Fallback: ExchangeRate-API (authenticated pair endpoint if EXCHANGERATE_API_KEY is set, else open endpoint).
 */
export async function fetchLiveUsdInrRate(): Promise<LiveFxQuote> {
  try {
    return await fetchFromFrankfurter();
  } catch (primaryError) {
    const primaryMessage =
      primaryError instanceof Error ? primaryError.message : String(primaryError);

    try {
      return await fetchFromExchangeRateApi();
    } catch (fallbackError) {
      const fallbackMessage =
        fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
      throw new Error(
        `All live FX providers failed. Primary (frankfurter): ${primaryMessage}. Fallback (exchangerate-api): ${fallbackMessage}`
      );
    }
  }
}
