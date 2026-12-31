import { describe, expect, it } from "vitest";
import {
  astrologicalProfileInputSchema,
  familyMemberInputSchema,
  lifeEventReminderInputSchema,
  spiritualProfileInputSchema,
} from "@/modules/account/account.types";
import {
  CURATED_VEDIC_FESTIVALS,
  buildUpcomingOccasions,
  computeNextOccurrenceDate,
  formatOccasionDateLabel,
} from "@/modules/account/account-overview.service";
import { AccountProfileError, assertExplicitConsent } from "@/modules/account/profiles.service";

describe("Track 4A — Account Profile & Reminder Zod Schemas", () => {
  it("validates spiritualProfileInputSchema with defaults and trims values", () => {
    const parsed = spiritualProfileInputSchema.parse({
      gotra: "  Bharadwaj ",
      kuldevta: "  Maa Vindhyavasini ",
      ishtaDevta: "Lord Shiva",
      tradition: "Vedic / Smarta",
      sankalpNotes: "Peace and well-being for the entire family",
    });

    expect(parsed.gotra).toBe("Bharadwaj");
    expect(parsed.kuldevta).toBe("Maa Vindhyavasini");
    expect(parsed.preferredLanguage).toBe("en-IN");
    expect(parsed.consentGranted).toBe(true);
  });

  it("rejects spiritualProfileInputSchema when fields exceed max lengths", () => {
    const res = spiritualProfileInputSchema.safeParse({
      gotra: "G".repeat(121),
    });
    expect(res.success).toBe(false);

    const notesRes = spiritualProfileInputSchema.safeParse({
      sankalpNotes: "N".repeat(601),
    });
    expect(notesRes.success).toBe(false);
  });

  it("validates astrologicalProfileInputSchema formats (DOB, TOB, coordinates, chartStyle)", () => {
    const parsed = astrologicalProfileInputSchema.parse({
      dob: "1992-08-15",
      tob: "07:45",
      pob: "Varanasi, UP, India",
      timezone: "Asia/Kolkata",
      latitude: 25.3176,
      longitude: 82.9739,
      chartStyle: "SOUTH_INDIAN",
      rashi: "Kumbha (Aquarius)",
      nakshatra: "Shatabhisha",
      consentGranted: true,
    });

    expect(parsed.chartStyle).toBe("SOUTH_INDIAN");
    expect(parsed.dob).toBe("1992-08-15");
    expect(parsed.tob).toBe("07:45");

    // Bad DOB format
    expect(
      astrologicalProfileInputSchema.safeParse({ dob: "15-08-1992" }).success
    ).toBe(false);

    // Bad TOB format
    expect(
      astrologicalProfileInputSchema.safeParse({ tob: "7:45 AM" }).success
    ).toBe(false);

    // Out of bounds coordinates
    expect(
      astrologicalProfileInputSchema.safeParse({ latitude: 120 }).success
    ).toBe(false);
    expect(
      astrologicalProfileInputSchema.safeParse({ longitude: -190 }).success
    ).toBe(false);
  });

  it("validates familyMemberInputSchema required fields and defaults", () => {
    const parsed = familyMemberInputSchema.parse({
      fullName: "  Ananya Sharma ",
      relation: "Spouse",
      gotra: "Kashyap",
    });

    expect(parsed.fullName).toBe("Ananya Sharma");
    expect(parsed.includeInSankalp).toBe(true);
    expect(parsed.consentGranted).toBe(true);

    expect(
      familyMemberInputSchema.safeParse({ fullName: "   ", relation: "Spouse" }).success
    ).toBe(false);
    expect(
      familyMemberInputSchema.safeParse({ fullName: "Rohan", relation: "" }).success
    ).toBe(false);
  });

  it("validates lifeEventReminderInputSchema MM-DD format and notifyDaysBefore bounds", () => {
    const parsed = lifeEventReminderInputSchema.parse({
      eventType: "SHRADDHA_TITHI",
      title: "  Pitru Shraddha Remembrance ",
      gregorianDate: "09-24",
      lunarTithi: "Ashwin Krishna Paksha Ashtami",
      notifyDaysBefore: 5,
    });

    expect(parsed.title).toBe("Pitru Shraddha Remembrance");
    expect(parsed.channelEmail).toBe(true);
    expect(parsed.channelSms).toBe(false);
    expect(parsed.active).toBe(true);

    // Invalid MM-DD format
    expect(
      lifeEventReminderInputSchema.safeParse({
        title: "Mom Birthday",
        gregorianDate: "2026-09-24",
      }).success
    ).toBe(false);

    // Out-of-range notifyDaysBefore
    expect(
      lifeEventReminderInputSchema.safeParse({
        title: "Anniversary",
        notifyDaysBefore: 45,
      }).success
    ).toBe(false);
  });
});

describe("Track 4A — Explicit Consent Enforcement", () => {
  it("allows saving when consentGranted is true", () => {
    expect(() => assertExplicitConsent(true, "Spiritual Profile")).not.toThrow();
  });

  it("throws AccountProfileError (400 CONSENT_REQUIRED) when consentGranted is false", () => {
    try {
      assertExplicitConsent(false, "Astrological Profile");
      expect.fail("Expected assertExplicitConsent to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(AccountProfileError);
      const profileErr = err as AccountProfileError;
      expect(profileErr.statusCode).toBe(400);
      expect(profileErr.code).toBe("CONSENT_REQUIRED");
      expect(profileErr.message).toContain("Astrological Profile");
    }
  });
});

describe("Track 4A — Upcoming Spiritual Occasions Sorting & Formatting", () => {
  it("includes all 5 curated Vedic festivals", () => {
    const titles = CURATED_VEDIC_FESTIVALS.map((f) => f.title);
    expect(titles).toEqual([
      "Mahashivratri",
      "Navratri",
      "Akshaya Tritiya",
      "Shravan Somvar",
      "Diwali Mahalakshmi Puja",
    ]);
  });

  it("rolls past MM-DD dates to the following year and formats dates deterministically", () => {
    const refDate = new Date("2026-05-01T10:00:00.000Z");

    const upcomingSameYear = computeNextOccurrenceDate("07-27", refDate);
    expect(upcomingSameYear?.toISOString()).toBe("2026-07-27T00:00:00.000Z");
    expect(formatOccasionDateLabel(upcomingSameYear!)).toBe("27 Jul 2026");

    const rolledNextYear = computeNextOccurrenceDate("02-15", refDate);
    expect(rolledNextYear?.toISOString()).toBe("2027-02-15T00:00:00.000Z");
    expect(formatOccasionDateLabel(rolledNextYear!)).toBe("15 Feb 2027");

    // Impossible calendar date returns null
    expect(computeNextOccurrenceDate("02-30", refDate)).toBeNull();
  });

  it("merges active personal reminders and curated festivals sorted chronologically, ignoring inactive reminders", () => {
    const refDate = new Date("2026-02-01T00:00:00.000Z");

    const occasions = buildUpcomingOccasions(
      [
        {
          id: "r1",
          eventType: "BIRTHDAY",
          title: "Mother's Birthday",
          gregorianDate: "02-15", // Same day as Mahashivratri -> personal LIFE_EVENT comes first
          lunarTithi: null,
          active: true,
        },
        {
          id: "r2",
          eventType: "ANNIVERSARY",
          title: "Wedding Anniversary",
          gregorianDate: "02-10",
          lunarTithi: "Magha Shukla Trayodashi",
          active: true,
        },
        {
          id: "r3",
          eventType: "CUSTOM",
          title: "Paused Event",
          gregorianDate: "02-05",
          lunarTithi: null,
          active: false,
        },
      ],
      refDate,
      6
    );

    // Paused reminder must be excluded
    expect(occasions.some((o) => o.title === "Paused Event")).toBe(false);

    // Expected chronological order:
    // 1. 10 Feb 2026 — Wedding Anniversary (LIFE_EVENT)
    // 2. 15 Feb 2026 — Mother's Birthday (LIFE_EVENT, tie-break priority over FESTIVAL)
    // 3. 15 Feb 2026 — Mahashivratri (FESTIVAL)
    // 4. 30 Mar 2026 — Navratri (FESTIVAL)
    // 5. 19 Apr 2026 — Akshaya Tritiya (FESTIVAL)
    // 6. 27 Jul 2026 — Shravan Somvar (FESTIVAL)
    expect(occasions.map((o) => o.title)).toEqual([
      "Wedding Anniversary",
      "Mother's Birthday",
      "Mahashivratri",
      "Navratri",
      "Akshaya Tritiya",
      "Shravan Somvar",
    ]);

    expect(occasions[0]?.dateLabel).toBe("10 Feb 2026 · Magha Shukla Trayodashi");
    expect(occasions[0]?.source).toBe("LIFE_EVENT");
    expect(occasions[2]?.source).toBe("FESTIVAL");
  });
});
