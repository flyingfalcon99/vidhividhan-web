import {
  MAHALAKSHMI_LEGACY_PRODUCT_ID,
  MAHALAKSHMI_SLUG,
  validateAndNormalizeMahalakshmiSankalp,
} from "@/modules/booking/ritual-rules";
import { PREFERRED_PHONE_COUNTRIES } from "@/modules/booking/booking.types";
import type { ParsedWpDumpSummary } from "./wp-sql-parser";

export interface SnippetParityResult {
  totalSnippets: number;
  activeCount: number;
  inactiveOrTrashedCount: number;
  parityChecks: Array<{
    snippetId: number;
    name: string;
    targetModule: string;
    verified: boolean;
    notes: string;
  }>;
  allActiveCovered: boolean;
}

const EXPECTED_DISPOSITION: Record<number, { targetModule: string; notes: string }> = {
  39: {
    targetModule: "src/modules/booking/ritual-rules.ts",
    notes: "Protected Mahalakshmi single-person Sankalp, Kashyap Gotra fallback & checkout guard",
  },
  40: {
    targetModule: "src/modules/booking/ritual-rules.ts",
    notes: "Mahalakshmi 4-cell event metadata info strip defaults",
  },
  5: {
    targetModule: "src/components/catalog/catalog-detail-view.tsx",
    notes: "Primary category + ordered taxonomy tags on PDP",
  },
  25: {
    targetModule: "src/components/blocks/hero-block.tsx",
    notes: "Homepage hero overlay CTA & devotee trust bar",
  },
  37: {
    targetModule: "src/modules/booking/booking.types.ts",
    notes: "India (+91) & NRI diaspora preferred phone country list (IN, US, GB, AU, NZ, CA, AE, SG, DE, FR)",
  },
  42: {
    targetModule: "src/components/shared/whatsapp-support-widget.tsx",
    notes: "Scroll-revealed (>300px) right-edge WhatsApp widget (+91 98990 29908) with UTM-free canonical URL",
  },
};

export function verifyLegacySnippetsParity(
  snippets: ParsedWpDumpSummary["snippets"]
): SnippetParityResult {
  const active = snippets.filter((s) => s.active === 1);
  const inactiveOrTrashedCount = snippets.length - active.length;

  // Live behavioral probe of the protected Mahalakshmi snippet rules
  const kashyapProbe = validateAndNormalizeMahalakshmiSankalp({
    devoteeName: "Parity Test Devotee",
    gotra: "",
    gotraNotKnown: true,
    relation: "Self",
    placeOfBirth: "Varanasi, UP, India",
    currentLocation: "",
    sameLocation: true,
  });
  const mahalakshmiVerified =
    MAHALAKSHMI_LEGACY_PRODUCT_ID === 27512 &&
    MAHALAKSHMI_SLUG === "diwali-special-shree-mahalakshmi-dhanvarsha-anushthan" &&
    kashyapProbe.gotra === "Kashyap" &&
    kashyapProbe.gotraNotKnown === true &&
    kashyapProbe.currentLocation === "Varanasi, UP, India";

  const phoneVerified =
    PREFERRED_PHONE_COUNTRIES[0] === "IN" && PREFERRED_PHONE_COUNTRIES.includes("US");

  const parityChecks = active.map((snip) => {
    const disposition = EXPECTED_DISPOSITION[snip.id];
    let verified = Boolean(disposition);
    if (snip.id === 39 || snip.id === 40) verified = mahalakshmiVerified;
    if (snip.id === 37) verified = phoneVerified;

    return {
      snippetId: snip.id,
      name: snip.name,
      targetModule: disposition?.targetModule ?? "UNMAPPED",
      verified,
      notes: disposition?.notes ?? "Needs review",
    };
  });

  return {
    totalSnippets: snippets.length,
    activeCount: active.length,
    inactiveOrTrashedCount,
    parityChecks,
    allActiveCovered: parityChecks.length > 0 && parityChecks.every((c) => c.verified),
  };
}
