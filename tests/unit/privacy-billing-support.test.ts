import { describe, expect, it } from "vitest";
import {
  ADDRESS_PURPOSES,
  CONSENT_TYPES,
  CURRENT_PRIVACY_POLICY_VERSION,
  SUPPORT_CATEGORIES,
  billingProfileInputSchema,
  createSupportTicketSchema,
  notificationPreferenceInputSchema,
  updateConsentInputSchema,
  userAddressInputSchema,
} from "@/modules/account/account.types";
import { deletionRequestInputSchema } from "@/modules/account/privacy-consent.service";
import { generateSupportTicketCode } from "@/modules/account/support.service";
import { Msg91SmsProvider } from "@/lib/adapters/sms.adapter";

describe("Phase 4 Track 4B — Address, GST Billing, Privacy, Support & MSG91 Stub", () => {
  describe("billingProfileInputSchema (GSTIN & B2B/B2C billing)", () => {
    const baseProfile = {
      label: "Corporate HQ",
      legalName: "Evexta Innovations Pvt. Ltd.",
      registeredAddress: {
        line1: "Plot 42, DLF Cyber City",
        line2: "Phase II",
        city: "Gurugram",
        postalCode: "122002",
      },
      stateCode: "HR",
      countryCode: "IN",
      isDefault: true,
    };

    it("accepts a valid 15-character Indian GSTIN and normalizes lowercase input to uppercase", () => {
      const parsed = billingProfileInputSchema.parse({
        ...baseProfile,
        gstin: "  06aaece1234f1z5 ",
      });

      expect(parsed.gstin).toBe("06AAECE1234F1Z5");
      expect(parsed.legalName).toBe("Evexta Innovations Pvt. Ltd.");
      expect(parsed.isDefault).toBe(true);
    });

    it("transforms blank or omitted GSTIN into null for unregistered B2C billing profiles", () => {
      const parsedBlank = billingProfileInputSchema.parse({
        ...baseProfile,
        gstin: "   ",
      });
      const parsedOmitted = billingProfileInputSchema.parse(baseProfile);

      expect(parsedBlank.gstin).toBeNull();
      expect(parsedOmitted.gstin).toBeNull();
    });

    it("rejects malformed GSTINs (wrong checksum marker, wrong length, invalid PAN pattern)", () => {
      const badGstins = [
        "06AAECE1234F1A5", // 14th char must be 'Z'
        "06AAECE1234", // too short
        "AA12345678901Z5", // state code must be 2 digits
        "06AAECE1234F0Z5", // 13th char cannot be 0
      ];

      for (const gstin of badGstins) {
        const res = billingProfileInputSchema.safeParse({
          ...baseProfile,
          gstin,
        });
        expect(res.success, `Expected GSTIN "${gstin}" to fail validation`).toBe(false);
      }
    });

    it("requires registeredAddress line1, city, and postalCode", () => {
      const res = billingProfileInputSchema.safeParse({
        ...baseProfile,
        registeredAddress: {
          line1: "AB", // too short (<3)
          city: "G", // too short (<2)
          postalCode: "12", // too short (<3)
        },
      });
      expect(res.success).toBe(false);
    });
  });

  describe("userAddressInputSchema (Samagri Shipping & Puja Prasadam)", () => {
    const baseAddress = {
      label: "Home Temple",
      fullName: "Aarav Sharma",
      phone: "+91 9876543210",
      line1: "Flat 12B, Lotus Boulevard",
      line2: "Sector 100",
      city: "Noida",
      stateCode: "UP",
      postalCode: "201304",
      countryCode: "IN",
    };

    it("supports SHIPPING, PRASADAM, and BOTH address purposes", () => {
      expect(ADDRESS_PURPOSES).toEqual(["SHIPPING", "PRASADAM", "BOTH"]);

      for (const purpose of ADDRESS_PURPOSES) {
        const parsed = userAddressInputSchema.parse({
          ...baseAddress,
          addressPurpose: purpose,
          isDefaultShipping: purpose !== "PRASADAM",
          isDefaultPrasadam: purpose !== "SHIPPING",
        });
        expect(parsed.addressPurpose).toBe(purpose);
      }
    });

    it("defaults addressPurpose to BOTH, countryCode to IN, and default flags to false", () => {
      const parsed = userAddressInputSchema.parse({
        label: "Parents Home",
        fullName: "Meera Devi",
        phone: "9810012345",
        line1: "14 Civil Lines",
        city: "Prayagraj",
        stateCode: "UP",
        postalCode: "211001",
      });

      expect(parsed.addressPurpose).toBe("BOTH");
      expect(parsed.countryCode).toBe("IN");
      expect(parsed.isDefaultShipping).toBe(false);
      expect(parsed.isDefaultPrasadam).toBe(false);
    });

    it("rejects unsupported address purposes and invalid country codes", () => {
      expect(
        userAddressInputSchema.safeParse({
          ...baseAddress,
          addressPurpose: "BILLING_ONLY",
        }).success
      ).toBe(false);

      expect(
        userAddressInputSchema.safeParse({
          ...baseAddress,
          countryCode: "IND",
        }).success
      ).toBe(false);
    });
  });

  describe("Privacy Consent & Notification Preference Schemas", () => {
    it("validates every ConsentType and locks policy version constant", () => {
      expect(CURRENT_PRIVACY_POLICY_VERSION).toBe("2026-12-v1");
      expect(CONSENT_TYPES).toHaveLength(5);

      for (const consentType of CONSENT_TYPES) {
        expect(
          updateConsentInputSchema.parse({ consentType, granted: true })
        ).toEqual({ consentType, granted: true });
        expect(
          updateConsentInputSchema.parse({ consentType, granted: false })
        ).toEqual({ consentType, granted: false });
      }
    });

    it("rejects unknown consent types and short deletion request reasons", () => {
      expect(
        updateConsentInputSchema.safeParse({
          consentType: "MARKETING_SPAM",
          granted: true,
        }).success
      ).toBe(false);

      expect(deletionRequestInputSchema.safeParse({ reason: "bye" }).success).toBe(false);
      expect(
        deletionRequestInputSchema.parse({
          reason: "Please purge my astrological and family profiles.",
        }).reason
      ).toBe("Please purge my astrological and family profiles.");
    });

    it("accepts partial notification preference updates", () => {
      const parsed = notificationPreferenceInputSchema.parse({
        bookingUpdatesEmail: true,
        bookingUpdatesSms: false,
        promotionalEmail: false,
      });

      expect(parsed.bookingUpdatesEmail).toBe(true);
      expect(parsed.bookingUpdatesSms).toBe(false);
      expect(parsed.reportReadyEmail).toBeUndefined();
    });
  });

  describe("Support Ticket Validation & Code Generator", () => {
    it("accepts valid Help & Support and Tirth Yatra enquiry payloads", () => {
      expect(SUPPORT_CATEGORIES).toContain("YATRA_ENQUIRY");
      expect(SUPPORT_CATEGORIES).toContain("BILLING_GST");

      const yatraTicket = createSupportTicketSchema.parse({
        category: "YATRA_ENQUIRY",
        priority: "HIGH",
        subject: "Kashi & Ayodhya Family Tirth Yatra",
        message: "We are a family of 6 planning a guided Kashi Vishwanath Rudrabhishek in November.",
      });

      expect(yatraTicket.category).toBe("YATRA_ENQUIRY");
      expect(yatraTicket.priority).toBe("HIGH");
    });

    it("rejects tickets with too-short subject or message", () => {
      expect(
        createSupportTicketSchema.safeParse({
          category: "BOOKING",
          subject: "Hi",
          message: "Short",
        }).success
      ).toBe(false);
    });

    it("generates VV-SUP-YYXXXX support ticket codes matching the locked contract", () => {
      const code = generateSupportTicketCode(new Date("2026-12-30T00:00:00.000Z"));
      expect(code).toMatch(/^VV-SUP-26[A-Z2-9]{4}$/);
    });
  });

  describe("Msg91SmsProvider disabled stub behavior", () => {
    it("reports disabled and returns a Coming Soon non-sending result when credentials are absent", async () => {
      const provider = new Msg91SmsProvider({ authKey: "", templateId: "" });

      expect(provider.name).toBe("msg91");
      expect(provider.enabled).toBe(false);

      const result = await provider.sendOtp({
        phoneE164: "+919876543210",
        otp: "123456",
      });

      expect(result).toEqual({
        sent: false,
        provider: "disabled",
        reason: expect.stringContaining("Coming Soon"),
      });
    });

    it("remains disabled if only one of authKey or templateId is provided", () => {
      const onlyKey = new Msg91SmsProvider({ authKey: "test-key", templateId: "" });
      const onlyTemplate = new Msg91SmsProvider({ authKey: "", templateId: "tpl-123" });

      expect(onlyKey.enabled).toBe(false);
      expect(onlyTemplate.enabled).toBe(false);
    });
  });
});
