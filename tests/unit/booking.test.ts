import { describe, expect, it } from "vitest";
import {
  FLOORPLAN_MAX_BYTES,
  MAHALAKSHMI_RELATION_OPTIONS,
} from "@/modules/booking/booking.types";
import { generateBookingCode } from "@/modules/booking/booking.service";
import { classifyReminderWindow } from "@/modules/booking/reminder.service";
import {
  BookingError,
  MAHALAKSHMI_CHECKOUT_GUARD_MESSAGE,
  MAHALAKSHMI_INFO_STRIP_DEFAULTS,
  MAHALAKSHMI_LEGACY_PRODUCT_ID,
  MAHALAKSHMI_SLUG,
  assertSinglePersonSankalpPresentForCheckout,
  computeScheduledAtUtcFromIst,
  isSinglePersonSankalpItem,
  validateAndNormalizeMahalakshmiSankalp,
  validateFloorplanUploadInput,
} from "@/modules/booking/ritual-rules";

describe("Track 3A — Protected Mahalakshmi Ritual Rules (WP Snippets #39 & #40)", () => {
  it("exports protected legacy constants and info strip defaults", () => {
    expect(MAHALAKSHMI_LEGACY_PRODUCT_ID).toBe(27512);
    expect(MAHALAKSHMI_SLUG).toBe("diwali-special-shree-mahalakshmi-dhanvarsha-anushthan");
    expect(MAHALAKSHMI_INFO_STRIP_DEFAULTS.location).toBe("Devbhoomi, Uttarakhand");
    expect(MAHALAKSHMI_INFO_STRIP_DEFAULTS.participation).toBe("One Individual");
  });

  it("identifies single-person Sankalp items by slug, archetypeMeta flag, or legacyProductId", () => {
    expect(isSinglePersonSankalpItem({ slug: MAHALAKSHMI_SLUG })).toBe(true);
    expect(
      isSinglePersonSankalpItem({
        slug: "other-puja",
        archetypeMeta: { requiresSinglePersonSankalp: true },
      })
    ).toBe(true);
    expect(
      isSinglePersonSankalpItem({
        slug: "other-puja",
        archetypeMeta: { legacyProductId: 27512 },
      })
    ).toBe(true);
    expect(
      isSinglePersonSankalpItem({
        slug: "satyanarayan-katha",
        archetypeMeta: { requiresSinglePersonSankalp: false, legacyProductId: 1001 },
      })
    ).toBe(false);
  });

  it("trims and normalizes valid Mahalakshmi Sankalp input", () => {
    const result = validateAndNormalizeMahalakshmiSankalp({
      devoteeName: "  Aarav Sharma  ",
      gotra: "  Bharadwaj ",
      gotraNotKnown: false,
      relation: "Self",
      placeOfBirth: "  Jaipur, Rajasthan, India ",
      currentLocation: "  Bengaluru, Karnataka, India ",
      sameLocation: false,
    });

    expect(result).toEqual({
      devoteeName: "Aarav Sharma",
      gotra: "Bharadwaj",
      gotraNotKnown: false,
      relation: "Self",
      placeOfBirth: "Jaipur, Rajasthan, India",
      currentLocation: "Bengaluru, Karnataka, India",
      sameLocation: false,
    });
  });

  it("enforces Kashyap Gotra server-side when gotraNotKnown=true", () => {
    const result = validateAndNormalizeMahalakshmiSankalp({
      devoteeName: "Meera Nair",
      gotra: "SomethingElseOrEmpty",
      gotraNotKnown: true,
      relation: "Spouse",
      placeOfBirth: "Kochi, Kerala, India",
      currentLocation: "Dubai, UAE",
      sameLocation: false,
    });

    expect(result.gotra).toBe("Kashyap");
    expect(result.gotraNotKnown).toBe(true);
  });

  it("rejects empty gotra when gotraNotKnown is false", () => {
    expect(() =>
      validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "Meera Nair",
        gotra: "   ",
        gotraNotKnown: false,
        relation: "Self",
        placeOfBirth: "Kochi, Kerala, India",
        currentLocation: "Kochi, Kerala, India",
      })
    ).toThrowError(BookingError);
  });

  it("syncs currentLocation to placeOfBirth server-side when sameLocation=true", () => {
    const result = validateAndNormalizeMahalakshmiSankalp({
      devoteeName: "Rohan Joshi",
      gotra: "Vashishtha",
      relation: "Parent",
      placeOfBirth: "  Haridwar, Uttarakhand, India ",
      currentLocation: "Ignored Different City",
      sameLocation: true,
    });

    expect(result.placeOfBirth).toBe("Haridwar, Uttarakhand, India");
    expect(result.currentLocation).toBe("Haridwar, Uttarakhand, India");
    expect(result.sameLocation).toBe(true);
  });

  it("rejects empty currentLocation when sameLocation=false", () => {
    expect(() =>
      validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "Rohan Joshi",
        gotra: "Vashishtha",
        relation: "Parent",
        placeOfBirth: "Haridwar, Uttarakhand, India",
        currentLocation: "",
        sameLocation: false,
      })
    ).toThrowError(BookingError);
  });

  it("accepts every relation in MAHALAKSHMI_RELATION_OPTIONS and rejects unlisted values", () => {
    for (const relation of MAHALAKSHMI_RELATION_OPTIONS) {
      const normalized = validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "Devotee Name",
        gotra: "Kashyap",
        relation,
        placeOfBirth: "Varanasi, UP, India",
        currentLocation: "Varanasi, UP, India",
      });
      expect(normalized.relation).toBe(relation);
    }

    for (const invalid of ["Cousin", "self", "Myself (Self)", ""]) {
      expect(() =>
        validateAndNormalizeMahalakshmiSankalp({
          devoteeName: "Devotee Name",
          gotra: "Kashyap",
          relation: invalid,
          placeOfBirth: "Varanasi, UP, India",
          currentLocation: "Varanasi, UP, India",
        })
      ).toThrowError(BookingError);
    }
  });

  it("enforces max length limits (120 for name/gotra, 150 for locations)", () => {
    expect(() =>
      validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "A".repeat(121),
        gotra: "Kashyap",
        relation: "Self",
        placeOfBirth: "Delhi, India",
        currentLocation: "Delhi, India",
      })
    ).toThrowError(BookingError);

    expect(() =>
      validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "Valid Name",
        gotra: "G".repeat(121),
        gotraNotKnown: false,
        relation: "Self",
        placeOfBirth: "Delhi, India",
        currentLocation: "Delhi, India",
      })
    ).toThrowError(BookingError);

    expect(() =>
      validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "Valid Name",
        gotra: "Kashyap",
        relation: "Self",
        placeOfBirth: "P".repeat(151),
        sameLocation: true,
      })
    ).toThrowError(BookingError);

    expect(() =>
      validateAndNormalizeMahalakshmiSankalp({
        devoteeName: "Valid Name",
        gotra: "Kashyap",
        relation: "Self",
        placeOfBirth: "Delhi, India",
        currentLocation: "L".repeat(151),
        sameLocation: false,
      })
    ).toThrowError(BookingError);
  });

  it("blocks checkout with exact legacy notice when single-person Sankalp metadata is missing or invalid", () => {
    try {
      assertSinglePersonSankalpPresentForCheckout([
        { slug: MAHALAKSHMI_SLUG, itemMeta: null },
      ]);
      expect.fail("Expected checkout guard to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(BookingError);
      expect((err as BookingError).message).toBe(MAHALAKSHMI_CHECKOUT_GUARD_MESSAGE);
      expect((err as BookingError).message).toBe(
        "Please complete the Sankalp registration form before checking out with this Pooja."
      );
      expect((err as BookingError).statusCode).toBe(400);
    }

    // Invalid partial sankalpData should also be blocked
    expect(() =>
      assertSinglePersonSankalpPresentForCheckout([
        {
          slug: "custom-puja",
          archetypeMeta: { legacyProductId: 27512 },
          itemMeta: { sankalpData: { devoteeName: "Only Name" } },
        },
      ])
    ).toThrow(MAHALAKSHMI_CHECKOUT_GUARD_MESSAGE);

    // Valid sankalpData passes
    expect(() =>
      assertSinglePersonSankalpPresentForCheckout([
        {
          slug: MAHALAKSHMI_SLUG,
          itemMeta: {
            sankalpData: {
              devoteeName: "Ananya Verma",
              gotraNotKnown: true,
              relation: "Self",
              placeOfBirth: "Lucknow, UP, India",
              sameLocation: true,
            },
          },
        },
        {
          slug: "brass-diya-set",
          itemMeta: null,
        },
      ])
    ).not.toThrow();
  });
});

describe("Track 3A — Vastu Floorplan Upload Validation", () => {
  it("accepts allowed MIME types up to 10 MB and derives safe extensions", () => {
    expect(
      validateFloorplanUploadInput({
        filename: "My Home Plan.PDF",
        contentType: "application/pdf",
        sizeBytes: FLOORPLAN_MAX_BYTES,
      })
    ).toEqual({
      filename: "My Home Plan.PDF",
      contentType: "application/pdf",
      sizeBytes: FLOORPLAN_MAX_BYTES,
      ext: "pdf",
    });

    expect(
      validateFloorplanUploadInput({
        filename: "layout.jpeg",
        contentType: "image/jpeg",
        sizeBytes: 2_500_000,
      }).ext
    ).toBe("jpg");

    expect(
      validateFloorplanUploadInput({
        filename: "layout.png",
        contentType: "image/png",
        sizeBytes: 512_000,
      }).ext
    ).toBe("png");

    expect(
      validateFloorplanUploadInput({
        filename: "layout.webp",
        contentType: "image/webp",
        sizeBytes: 256_000,
      }).ext
    ).toBe("webp");
  });

  it("rejects disallowed MIME types and files exceeding 10 MB", () => {
    expect(() =>
      validateFloorplanUploadInput({
        filename: "exploit.svg",
        contentType: "image/svg+xml",
        sizeBytes: 1024,
      })
    ).toThrowError(BookingError);

    expect(() =>
      validateFloorplanUploadInput({
        filename: "script.html",
        contentType: "text/html",
        sizeBytes: 512,
      })
    ).toThrowError(BookingError);

    try {
      validateFloorplanUploadInput({
        filename: "huge-blueprint.pdf",
        contentType: "application/pdf",
        sizeBytes: FLOORPLAN_MAX_BYTES + 1,
      });
      expect.fail("Expected size > 10 MB to fail");
    } catch (err) {
      expect(err).toBeInstanceOf(BookingError);
      expect((err as BookingError).code).toBe("INVALID_FLOORPLAN_SIZE");
    }

    expect(() =>
      validateFloorplanUploadInput({
        filename: "empty.pdf",
        contentType: "application/pdf",
        sizeBytes: 0,
      })
    ).toThrowError(BookingError);
  });
});

describe("Track 3A — IST to UTC Scheduling & Reminder Window Selection", () => {
  it("converts IST slotDate + startTimeIst to exact UTC timestamps including midnight rollover", () => {
    // 06:00 IST = 00:30 UTC same day
    expect(computeScheduledAtUtcFromIst("2026-11-06", "06:00").toISOString()).toBe(
      "2026-11-06T00:30:00.000Z"
    );

    // 11:45 IST = 06:15 UTC same day
    expect(computeScheduledAtUtcFromIst("2026-11-06", "11:45").toISOString()).toBe(
      "2026-11-06T06:15:00.000Z"
    );

    // 02:00 IST = 20:30 UTC previous day
    expect(computeScheduledAtUtcFromIst("2026-11-06", "02:00").toISOString()).toBe(
      "2026-11-05T20:30:00.000Z"
    );
  });

  it("rejects malformed or impossible IST slot dates and times", () => {
    expect(() => computeScheduledAtUtcFromIst("2026-02-30", "06:00")).toThrowError(BookingError);
    expect(() => computeScheduledAtUtcFromIst("2026-11-06", "25:00")).toThrowError(BookingError);
    expect(() => computeScheduledAtUtcFromIst("06-11-2026", "06:00")).toThrowError(BookingError);
  });

  it("classifies 24h and 2h reminder windows accurately without duplicate sends", () => {
    const now = new Date("2026-11-05T06:00:00.000Z");

    // 23 hours away -> 24h reminder
    expect(
      classifyReminderWindow(
        {
          status: "SCHEDULED",
          scheduledAt: new Date(now.getTime() + 23 * 60 * 60 * 1000),
          reminder24hSentAt: null,
          reminder2hSentAt: null,
        },
        now
      )
    ).toBe("24h");

    // 23 hours away, 24h already sent -> null
    expect(
      classifyReminderWindow(
        {
          status: "ASSIGNED",
          scheduledAt: new Date(now.getTime() + 23 * 60 * 60 * 1000),
          reminder24hSentAt: new Date("2026-11-05T05:30:00.000Z"),
          reminder2hSentAt: null,
        },
        now
      )
    ).toBeNull();

    // 1.5 hours away, 24h already sent -> 2h reminder
    expect(
      classifyReminderWindow(
        {
          status: "ASSIGNED",
          scheduledAt: new Date(now.getTime() + 90 * 60 * 1000),
          reminder24hSentAt: new Date("2026-11-04T08:00:00.000Z"),
          reminder2hSentAt: null,
        },
        now
      )
    ).toBe("2h");

    // 1.5 hours away, 2h already sent -> null
    expect(
      classifyReminderWindow(
        {
          status: "SCHEDULED",
          scheduledAt: new Date(now.getTime() + 90 * 60 * 1000),
          reminder24hSentAt: new Date("2026-11-04T08:00:00.000Z"),
          reminder2hSentAt: new Date("2026-11-05T05:45:00.000Z"),
        },
        now
      )
    ).toBeNull();

    // >24 hours away -> null
    expect(
      classifyReminderWindow(
        {
          status: "SCHEDULED",
          scheduledAt: new Date(now.getTime() + 25 * 60 * 60 * 1000),
          reminder24hSentAt: null,
          reminder2hSentAt: null,
        },
        now
      )
    ).toBeNull();

    // Already started (past) -> null
    expect(
      classifyReminderWindow(
        {
          status: "SCHEDULED",
          scheduledAt: new Date(now.getTime() - 60 * 1000),
          reminder24hSentAt: null,
          reminder2hSentAt: null,
        },
        now
      )
    ).toBeNull();

    // Non-remindable status -> null
    expect(
      classifyReminderWindow(
        {
          status: "PENDING_INTAKE",
          scheduledAt: new Date(now.getTime() + 60 * 60 * 1000),
          reminder24hSentAt: null,
          reminder2hSentAt: null,
        },
        now
      )
    ).toBeNull();

    expect(
      classifyReminderWindow(
        {
          status: "CANCELLED",
          scheduledAt: new Date(now.getTime() + 60 * 60 * 1000),
          reminder24hSentAt: null,
          reminder2hSentAt: null,
        },
        now
      )
    ).toBeNull();
  });

  it("generates booking codes matching VV-BK-YYXXXX format", () => {
    const code = generateBookingCode(new Date("2026-11-06T00:00:00.000Z"));
    expect(code).toMatch(/^VV-BK-26[A-Z2-9]{4}$/);
  });
});
