import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type SupportedCurrency = "INR" | "USD";

export function resolveCurrencyFromCountry(
  countryCode: string | null | undefined
): SupportedCurrency {
  if (!countryCode) return "INR";
  return countryCode.trim().toUpperCase() === "IN" ? "INR" : "USD";
}
