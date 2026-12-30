import type { CatalogArchetypeMeta } from "@/db/schema/catalog";
import type { SankalpDataPayload } from "@/db/schema/booking";
import {
  FLOORPLAN_ALLOWED_MIMES,
  FLOORPLAN_MAX_BYTES,
  MAHALAKSHMI_RELATION_OPTIONS,
  floorplanPresignSchema,
  type MahalakshmiRelation,
  type MuhuratSlotDto,
} from "@/modules/booking/booking.types";

/**
 * Protected legacy Mahalakshmi Pooja constants (ported from active WP Snippets #39 & #40).
 */
export const MAHALAKSHMI_LEGACY_PRODUCT_ID = 27512;
export const MAHALAKSHMI_SLUG = "diwali-special-shree-mahalakshmi-dhanvarsha-anushthan";
export const MAHALAKSHMI_SKU = "DIWALI-DHANVARSH-2026";
export const MAHALAKSHMI_PRICE_INR_PAISE = 75_100; // ₹751
export const MAHALAKSHMI_DEFAULT_GOTRA = "Kashyap";
export const MAHALAKSHMI_CHECKOUT_GUARD_MESSAGE =
  "Please complete the Sankalp registration form before checking out with this Pooja.";

export const MAHALAKSHMI_INFO_STRIP_DEFAULTS = {
  eyebrow: "DIWALI SPECIAL POOJA",
  poojaDate: "6 November 2026",
  registrationCloses: "3 November 2026",
  location: "Devbhoomi, Uttarakhand",
  participation: "One Individual",
  purpose: "Prosperity, Abundance & Well-being",
  orderedCategories: ["Wealth", "Money", "Prosperity"] as const,
} as const;

export const FLOORPLAN_MIME_TO_EXT: Record<(typeof FLOORPLAN_ALLOWED_MIMES)[number], string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export class BookingError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly alternatives?: MuhuratSlotDto[];

  constructor(
    message: string,
    statusCode = 400,
    code = "BOOKING_ERROR",
    alternatives?: MuhuratSlotDto[]
  ) {
    super(message);
    this.name = "BookingError";
    this.statusCode = statusCode;
    this.code = code;
    if (alternatives !== undefined) {
      this.alternatives = alternatives;
    }
  }
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function unicodeLength(value: string): number {
  return Array.from(value).length;
}

/**
 * Identifies any catalog/cart/order item that requires the protected single-person
 * Mahalakshmi Sankalp workflow (WP Snippet #39).
 */
export function isSinglePersonSankalpItem(item: {
  slug?: string | null;
  archetypeMeta?: CatalogArchetypeMeta | null;
}): boolean {
  if (item.slug === MAHALAKSHMI_SLUG) {
    return true;
  }
  if (item.archetypeMeta?.requiresSinglePersonSankalp === true) {
    return true;
  }
  if (item.archetypeMeta?.legacyProductId === MAHALAKSHMI_LEGACY_PRODUCT_ID) {
    return true;
  }
  return false;
}

export interface MahalakshmiSankalpInput {
  devoteeName?: string;
  gotra?: string;
  gotraNotKnown?: boolean;
  relation?: string;
  placeOfBirth?: string;
  currentLocation?: string;
  sameLocation?: boolean;
  nakshatra?: string;
  rashi?: string;
  sankalpIntention?: string;
  preferredLanguage?: string;
}

const VALID_RELATIONS = new Set<string>(MAHALAKSHMI_RELATION_OPTIONS);

/**
 * Typed port of legacy `vvpb2_validate` (WP Snippet #39):
 * - Trims all strings.
 * - Validates devoteeName non-empty <= 120 chars.
 * - Enforces gotra = "Kashyap" server-side when gotraNotKnown === true; otherwise non-empty <= 120 chars.
 * - Validates relation strictly against MAHALAKSHMI_RELATION_OPTIONS.
 * - Validates placeOfBirth non-empty <= 150 chars.
 * - Enforces currentLocation = placeOfBirth when sameLocation === true; otherwise non-empty <= 150 chars.
 */
export function validateAndNormalizeMahalakshmiSankalp(
  input: MahalakshmiSankalpInput
): SankalpDataPayload {
  const devoteeName = cleanText(input.devoteeName);
  if (!devoteeName) {
    throw new BookingError("Participant's full name is required.", 400, "SANKALP_VALIDATION_ERROR");
  }
  if (unicodeLength(devoteeName) > 120) {
    throw new BookingError(
      "Participant's full name must be 120 characters or fewer.",
      400,
      "SANKALP_VALIDATION_ERROR"
    );
  }

  const gotraNotKnown = input.gotraNotKnown === true;
  let gotra: string;
  if (gotraNotKnown) {
    gotra = MAHALAKSHMI_DEFAULT_GOTRA;
  } else {
    gotra = cleanText(input.gotra);
    if (!gotra) {
      throw new BookingError(
        "Gotra is required unless you choose Kashyap Gotra.",
        400,
        "SANKALP_VALIDATION_ERROR"
      );
    }
    if (unicodeLength(gotra) > 120) {
      throw new BookingError(
        "Gotra must be 120 characters or fewer.",
        400,
        "SANKALP_VALIDATION_ERROR"
      );
    }
  }

  const relation = cleanText(input.relation);
  if (!relation || !VALID_RELATIONS.has(relation)) {
    throw new BookingError(
      "Please select a valid relationship for this Sankalp.",
      400,
      "SANKALP_VALIDATION_ERROR"
    );
  }

  const placeOfBirth = cleanText(input.placeOfBirth);
  if (!placeOfBirth) {
    throw new BookingError("Place of birth is required.", 400, "SANKALP_VALIDATION_ERROR");
  }
  if (unicodeLength(placeOfBirth) > 150) {
    throw new BookingError(
      "Place of birth must be 150 characters or fewer.",
      400,
      "SANKALP_VALIDATION_ERROR"
    );
  }

  const sameLocation = input.sameLocation === true;
  let currentLocation: string;
  if (sameLocation) {
    currentLocation = placeOfBirth;
  } else {
    currentLocation = cleanText(input.currentLocation);
    if (!currentLocation) {
      throw new BookingError("Current location is required.", 400, "SANKALP_VALIDATION_ERROR");
    }
    if (unicodeLength(currentLocation) > 150) {
      throw new BookingError(
        "Current location must be 150 characters or fewer.",
        400,
        "SANKALP_VALIDATION_ERROR"
      );
    }
  }

  const normalized: SankalpDataPayload = {
    devoteeName,
    gotra,
    gotraNotKnown,
    relation: relation as MahalakshmiRelation,
    placeOfBirth,
    currentLocation,
    sameLocation,
  };

  const nakshatra = cleanText(input.nakshatra);
  if (nakshatra) normalized.nakshatra = nakshatra.slice(0, 80);

  const rashi = cleanText(input.rashi);
  if (rashi) normalized.rashi = rashi.slice(0, 80);

  const sankalpIntention = cleanText(input.sankalpIntention);
  if (sankalpIntention) normalized.sankalpIntention = sankalpIntention.slice(0, 500);

  const preferredLanguage = cleanText(input.preferredLanguage);
  if (preferredLanguage) normalized.preferredLanguage = preferredLanguage.slice(0, 40);

  return normalized;
}

export interface CheckoutSankalpGuardItem {
  slug?: string | null;
  archetypeMeta?: CatalogArchetypeMeta | null;
  itemMeta?: Record<string, unknown> | null;
}

/**
 * Checkout bypass prevention guard (ported from legacy `woocommerce_check_cart_items` in Snippet #39).
 * Blocks checkout if any item requiring single-person Sankalp lacks valid `itemMeta.sankalpData`.
 */
export function assertSinglePersonSankalpPresentForCheckout(
  items: ReadonlyArray<CheckoutSankalpGuardItem>
): void {
  for (const item of items) {
    if (!isSinglePersonSankalpItem(item)) {
      continue;
    }

    const rawSankalp = item.itemMeta?.sankalpData;
    if (!rawSankalp || typeof rawSankalp !== "object" || Array.isArray(rawSankalp)) {
      throw new BookingError(MAHALAKSHMI_CHECKOUT_GUARD_MESSAGE, 400, "SANKALP_REQUIRED");
    }

    try {
      validateAndNormalizeMahalakshmiSankalp(rawSankalp as MahalakshmiSankalpInput);
    } catch {
      throw new BookingError(MAHALAKSHMI_CHECKOUT_GUARD_MESSAGE, 400, "SANKALP_REQUIRED");
    }
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Converts an IST slot date (YYYY-MM-DD) + start time (HH:MM) to an exact UTC Date.
 * India Standard Time is fixed at UTC+05:30 year-round (no DST).
 */
export function computeScheduledAtUtcFromIst(slotDate: string, startTimeIst: string): Date {
  const datePart = slotDate.trim();
  const timePart = startTimeIst.trim();

  if (!DATE_RE.test(datePart) || !TIME_RE.test(timePart)) {
    throw new BookingError(
      "Invalid Muhurat slot date or IST start time.",
      400,
      "INVALID_SLOT_TIMESTAMP"
    );
  }

  const [yearStr, monthStr, dayStr] = datePart.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  // Verify calendar validity (rejects e.g. 2026-02-30)
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() + 1 !== month ||
    calendarCheck.getUTCDate() !== day
  ) {
    throw new BookingError("Invalid calendar date for Muhurat slot.", 400, "INVALID_SLOT_DATE");
  }

  const isoIst = `${datePart}T${timePart}:00+05:30`;
  const parsed = new Date(isoIst);
  if (Number.isNaN(parsed.getTime())) {
    throw new BookingError(
      "Unable to compute UTC timestamp from IST slot.",
      400,
      "INVALID_SLOT_TIMESTAMP"
    );
  }

  return parsed;
}

export interface ValidatedFloorplanUpload {
  filename: string;
  contentType: (typeof FLOORPLAN_ALLOWED_MIMES)[number];
  sizeBytes: number;
  ext: string;
}

/**
 * Validates Vastu floorplan upload metadata (MIME allowlist & 10 MB ceiling)
 * and derives a safe file extension strictly from the validated MIME type.
 */
export function validateFloorplanUploadInput(input: {
  filename?: unknown;
  contentType?: unknown;
  sizeBytes?: unknown;
}): ValidatedFloorplanUpload {
  const parsed = floorplanPresignSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    if (fieldErrors.contentType) {
      throw new BookingError(
        `Unsupported floorplan file type. Allowed types: ${FLOORPLAN_ALLOWED_MIMES.join(", ")}.`,
        400,
        "INVALID_FLOORPLAN_MIME"
      );
    }
    if (fieldErrors.sizeBytes) {
      throw new BookingError(
        `Floorplan file size must be between 1 byte and ${Math.round(FLOORPLAN_MAX_BYTES / (1024 * 1024))} MB.`,
        400,
        "INVALID_FLOORPLAN_SIZE"
      );
    }
    throw new BookingError("Invalid floorplan upload request.", 400, "INVALID_FLOORPLAN_UPLOAD");
  }

  return {
    filename: parsed.data.filename,
    contentType: parsed.data.contentType,
    sizeBytes: parsed.data.sizeBytes,
    ext: FLOORPLAN_MIME_TO_EXT[parsed.data.contentType],
  };
}
