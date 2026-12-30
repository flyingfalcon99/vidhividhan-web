import { describe, expect, it } from "vitest";
import {
  RazorpayPaymentProvider,
  SimulatedPaymentProvider,
  computeHmacSha256Hex,
  verifyRazorpayHmacSignature,
} from "@/lib/adapters/payment.adapter";
import {
  calculateOrderTaxAndTotals,
  calculateShippingMinor,
} from "@/modules/checkout/tax.service";
import { FX_RATE_SCALE, scaleFxRate, unscaleFxRate } from "@/modules/currency/currency.types";

describe("F09 Tax Engine — calculateOrderTaxAndTotals", () => {
  describe("Intra-state GST (HR -> HR: 50/50 CGST + SGST)", () => {
    it("splits 18% GST equally into CGST and SGST when buyer state matches seller state", () => {
      const result = calculateOrderTaxAndTotals({
        lines: [{ id: "var-consult", lineTotalMinor: 200_000, gstRateBps: 1800 }],
        discountMinor: 0,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      expect(result.subtotalMinor).toBe(200_000);
      expect(result.discountMinor).toBe(0);
      expect(result.shippingMinor).toBe(0);
      expect(result.taxMinor).toBe(36_000); // 18% of ₹2,000 = ₹360
      expect(result.totalMinor).toBe(236_000);
      expect(result.taxBreakdown).toEqual({
        mode: "INTRA_STATE_GST",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
        cgstMinor: 18_000,
        sgstMinor: 18_000,
        igstMinor: 0,
        totalTaxMinor: 36_000,
      });
      expect(result.lineTaxes).toEqual([
        {
          id: "var-consult",
          lineTotalMinor: 200_000,
          allocatedDiscountMinor: 0,
          taxableMinor: 200_000,
          gstRateBps: 1800,
          taxMinor: 36_000,
        },
      ]);
    });

    it("matches seller and buyer state codes case-insensitively with whitespace trimmed", () => {
      const result = calculateOrderTaxAndTotals({
        lines: [{ id: "var-1", lineTotalMinor: 100_000, gstRateBps: 1200 }],
        discountMinor: 0,
        shippingMinor: 9_900,
        currency: "INR",
        sellerStateCode: " hr ",
        buyerStateCode: "Hr",
      });

      expect(result.taxBreakdown.mode).toBe("INTRA_STATE_GST");
      expect(result.taxBreakdown.sellerStateCode).toBe("HR");
      expect(result.taxBreakdown.buyerStateCode).toBe("HR");
      expect(result.taxBreakdown.cgstMinor).toBe(6_000);
      expect(result.taxBreakdown.sgstMinor).toBe(6_000);
      expect(result.taxBreakdown.igstMinor).toBe(0);
      expect(result.totalMinor).toBe(100_000 + 9_900 + 12_000);
    });

    it("preserves exact tax total when odd-paise intra-state GST is split into CGST + SGST", () => {
      // 18% of 105 paise = 18.9 -> 19 paise total tax -> CGST 9 + SGST 10 = 19
      const result = calculateOrderTaxAndTotals({
        lines: [{ id: "var-odd", lineTotalMinor: 105, gstRateBps: 1800 }],
        discountMinor: 0,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      expect(result.taxMinor).toBe(19);
      expect(result.taxBreakdown.cgstMinor + result.taxBreakdown.sgstMinor).toBe(result.taxMinor);
      expect(result.taxBreakdown.igstMinor).toBe(0);
    });
  });

  describe("Inter-state GST (HR -> MH: 100% IGST)", () => {
    it("places 100% of GST into IGST when buyer state differs from seller state", () => {
      const result = calculateOrderTaxAndTotals({
        lines: [
          { id: "puja-exempt", lineTotalMinor: 210_000, gstRateBps: 0 },
          { id: "samagri-12", lineTotalMinor: 100_000, gstRateBps: 1200 },
          { id: "astro-18", lineTotalMinor: 150_000, gstRateBps: 1800 },
        ],
        discountMinor: 0,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "MH",
      });

      // Tax: 0 + 12,000 + 27,000 = 39,000 paise
      expect(result.subtotalMinor).toBe(460_000);
      expect(result.taxMinor).toBe(39_000);
      expect(result.totalMinor).toBe(499_000);
      expect(result.taxBreakdown).toEqual({
        mode: "INTER_STATE_GST",
        sellerStateCode: "HR",
        buyerStateCode: "MH",
        cgstMinor: 0,
        sgstMinor: 0,
        igstMinor: 39_000,
        totalTaxMinor: 39_000,
      });
    });

    it("defaults to INTER_STATE_GST when buyerStateCode is omitted or null", () => {
      const result = calculateOrderTaxAndTotals({
        lines: [{ id: "var-1", lineTotalMinor: 100_000, gstRateBps: 1800 }],
        discountMinor: 0,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: null,
      });

      expect(result.taxBreakdown.mode).toBe("INTER_STATE_GST");
      expect(result.taxBreakdown.buyerStateCode).toBeNull();
      expect(result.taxBreakdown.igstMinor).toBe(18_000);
      expect(result.taxBreakdown.cgstMinor).toBe(0);
      expect(result.taxBreakdown.sgstMinor).toBe(0);
    });
  });

  describe("Zero-rated USD export", () => {
    it("charges 0 tax across all lines for USD orders even when gstRateBps > 0", () => {
      const result = calculateOrderTaxAndTotals({
        lines: [
          { id: "consult-usd", lineTotalMinor: 5_000, gstRateBps: 1800 },
          { id: "yantra-usd", lineTotalMinor: 4_000, gstRateBps: 1200 },
        ],
        discountMinor: 500,
        shippingMinor: 1_500,
        currency: "USD",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      expect(result.subtotalMinor).toBe(9_000);
      expect(result.discountMinor).toBe(500);
      expect(result.shippingMinor).toBe(1_500);
      expect(result.taxMinor).toBe(0);
      expect(result.totalMinor).toBe(10_000); // 9000 - 500 + 1500 + 0
      expect(result.taxBreakdown).toEqual({
        mode: "ZERO_RATED_EXPORT",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
        cgstMinor: 0,
        sgstMinor: 0,
        igstMinor: 0,
        totalTaxMinor: 0,
      });
      expect(result.lineTaxes.every((line) => line.taxMinor === 0)).toBe(true);
    });
  });

  describe("Discount pro-ration before GST calculation", () => {
    it("pro-rates discount proportionally across mixed-rate lines before applying GST", () => {
      // Subtotal = 300,000 + 100,000 = 400,000 paise (75% / 25%)
      // Discount = 40,000 paise -> Line 1 gets 30,000, Line 2 gets 10,000
      // Taxable: Line 1 = 270,000 @ 0% = 0; Line 2 = 90,000 @ 18% = 16,200
      const result = calculateOrderTaxAndTotals({
        lines: [
          { id: "puja", lineTotalMinor: 300_000, gstRateBps: 0 },
          { id: "consult", lineTotalMinor: 100_000, gstRateBps: 1800 },
        ],
        discountMinor: 40_000,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      expect(result.lineTaxes[0]).toEqual({
        id: "puja",
        lineTotalMinor: 300_000,
        allocatedDiscountMinor: 30_000,
        taxableMinor: 270_000,
        gstRateBps: 0,
        taxMinor: 0,
      });
      expect(result.lineTaxes[1]).toEqual({
        id: "consult",
        lineTotalMinor: 100_000,
        allocatedDiscountMinor: 10_000,
        taxableMinor: 90_000,
        gstRateBps: 1800,
        taxMinor: 16_200,
      });
      expect(result.taxMinor).toBe(16_200);
      expect(result.taxBreakdown.cgstMinor).toBe(8_100);
      expect(result.taxBreakdown.sgstMinor).toBe(8_100);
      expect(result.totalMinor).toBe(400_000 - 40_000 + 16_200);
    });

    it("distributes indivisible discount paise exactly using largest-remainder rounding", () => {
      // 3 equal lines of 100,000 each; discount 100 -> allocated 34, 33, 33 (sum === 100)
      const result = calculateOrderTaxAndTotals({
        lines: [
          { id: "a", lineTotalMinor: 100_000, gstRateBps: 1800 },
          { id: "b", lineTotalMinor: 100_000, gstRateBps: 1800 },
          { id: "c", lineTotalMinor: 100_000, gstRateBps: 1800 },
        ],
        discountMinor: 100,
        shippingMinor: 0,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "DL",
      });

      const sumAllocated = result.lineTaxes.reduce(
        (sum, line) => sum + line.allocatedDiscountMinor,
        0
      );
      expect(sumAllocated).toBe(100);
      expect(result.lineTaxes.map((l) => l.allocatedDiscountMinor)).toEqual([34, 33, 33]);
    });

    it("clamps discount to subtotal so taxable base and total never go negative", () => {
      const result = calculateOrderTaxAndTotals({
        lines: [{ id: "only", lineTotalMinor: 50_000, gstRateBps: 1800 }],
        discountMinor: 90_000,
        shippingMinor: 9_900,
        currency: "INR",
        sellerStateCode: "HR",
        buyerStateCode: "HR",
      });

      expect(result.discountMinor).toBe(50_000);
      expect(result.taxMinor).toBe(0);
      expect(result.totalMinor).toBe(9_900);
    });
  });
});

describe("F09 Shipping Calculator — calculateShippingMinor", () => {
  it("returns 0 for digital-only carts (requiresShipping: false) in both INR and USD", () => {
    expect(
      calculateShippingMinor({
        requiresShipping: false,
        totalWeightGrams: 5_000,
        subtotalAfterDiscountMinor: 10_000,
        currency: "INR",
      })
    ).toBe(0);

    expect(
      calculateShippingMinor({
        requiresShipping: false,
        totalWeightGrams: 5_000,
        subtotalAfterDiscountMinor: 1_000,
        currency: "USD",
      })
    ).toBe(0);
  });

  describe("INR domestic shipping tiers", () => {
    it("is free when subtotalAfterDiscountMinor is ₹2,500 (250,000 paise) or above", () => {
      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 3_500,
          subtotalAfterDiscountMinor: 250_000,
          currency: "INR",
        })
      ).toBe(0);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 800,
          subtotalAfterDiscountMinor: 350_000,
          currency: "INR",
        })
      ).toBe(0);
    });

    it("charges ₹99 up to 1kg and ₹50 per additional 500g slab below ₹2,500", () => {
      // 0g and 1000g -> ₹99 (9,900 paise)
      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 0,
          subtotalAfterDiscountMinor: 150_000,
          currency: "INR",
        })
      ).toBe(9_900);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_000,
          subtotalAfterDiscountMinor: 249_999,
          currency: "INR",
        })
      ).toBe(9_900);

      // 1001g and 1500g -> ₹99 + ₹50 = ₹149 (14,900 paise)
      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_001,
          subtotalAfterDiscountMinor: 150_000,
          currency: "INR",
        })
      ).toBe(14_900);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_500,
          subtotalAfterDiscountMinor: 150_000,
          currency: "INR",
        })
      ).toBe(14_900);

      // 1501g and 2000g -> ₹99 + ₹100 = ₹199 (19,900 paise)
      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_501,
          subtotalAfterDiscountMinor: 150_000,
          currency: "INR",
        })
      ).toBe(19_900);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 2_000,
          subtotalAfterDiscountMinor: 150_000,
          currency: "INR",
        })
      ).toBe(19_900);
    });
  });

  describe("USD international shipping tiers", () => {
    it("is free at $120 (12,000 cents) and above", () => {
      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 2_500,
          subtotalAfterDiscountMinor: 12_000,
          currency: "USD",
        })
      ).toBe(0);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_200,
          subtotalAfterDiscountMinor: 25_000,
          currency: "USD",
        })
      ).toBe(0);
    });

    it("charges $15 up to 1kg and $6 per additional 500g slab below $120", () => {
      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 600,
          subtotalAfterDiscountMinor: 8_000,
          currency: "USD",
        })
      ).toBe(1_500);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_000,
          subtotalAfterDiscountMinor: 11_999,
          currency: "USD",
        })
      ).toBe(1_500);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 1_001,
          subtotalAfterDiscountMinor: 8_000,
          currency: "USD",
        })
      ).toBe(2_100);

      expect(
        calculateShippingMinor({
          requiresShipping: true,
          totalWeightGrams: 2_000,
          subtotalAfterDiscountMinor: 8_000,
          currency: "USD",
        })
      ).toBe(2_700);
    });
  });
});

describe("Payment Adapter — Razorpay & Simulated HMAC-SHA256 verification", () => {
  const keySecret = "rzp_test_secret_123456789";
  const webhookSecret = "whsec_vidhividhan_987654321";

  it("verifies valid Razorpay checkout signatures and rejects tampered or wrong-secret ones", () => {
    const orderId = "order_Q1a2b3c4d5e6f7";
    const paymentId = "pay_R9z8y7x6w5v4u3";
    const payload = `${orderId}|${paymentId}`;
    const validSignature = computeHmacSha256Hex(payload, keySecret);

    expect(verifyRazorpayHmacSignature(payload, validSignature, keySecret)).toBe(true);

    // Tampered payload
    expect(verifyRazorpayHmacSignature(`${orderId}|pay_tampered`, validSignature, keySecret)).toBe(
      false
    );

    // Tampered signature (flip last char)
    const flippedLast = validSignature.endsWith("a") ? "b" : "a";
    const tamperedSig = `${validSignature.slice(0, -1)}${flippedLast}`;
    expect(verifyRazorpayHmacSignature(payload, tamperedSig, keySecret)).toBe(false);

    // Wrong secret
    expect(verifyRazorpayHmacSignature(payload, validSignature, "wrong_secret")).toBe(false);

    // Different length / empty values must return false without throwing
    expect(verifyRazorpayHmacSignature(payload, "short", keySecret)).toBe(false);
    expect(verifyRazorpayHmacSignature(payload, "", keySecret)).toBe(false);
    expect(verifyRazorpayHmacSignature(payload, validSignature, "")).toBe(false);
  });

  it("verifies Razorpay checkout and webhook signatures via RazorpayPaymentProvider", () => {
    const provider = new RazorpayPaymentProvider({
      keyId: "rzp_test_key123",
      keySecret,
      webhookSecret,
    });

    const providerOrderId = "order_TestOrder001";
    const providerPaymentId = "pay_TestPay001";
    const checkoutSig = computeHmacSha256Hex(`${providerOrderId}|${providerPaymentId}`, keySecret);

    expect(
      provider.verifyCheckoutSignature({
        providerOrderId,
        providerPaymentId,
        signature: checkoutSig,
      })
    ).toBe(true);

    expect(
      provider.verifyCheckoutSignature({
        providerOrderId,
        providerPaymentId: "pay_WrongPay",
        signature: checkoutSig,
      })
    ).toBe(false);

    const rawWebhookBody = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: providerPaymentId, order_id: providerOrderId } } },
    });
    const webhookSig = computeHmacSha256Hex(rawWebhookBody, webhookSecret);

    expect(provider.verifyWebhookSignature(rawWebhookBody, webhookSig)).toBe(true);
    expect(provider.verifyWebhookSignature(`${rawWebhookBody} `, webhookSig)).toBe(false);
    expect(
      provider.verifyWebhookSignature(
        rawWebhookBody,
        computeHmacSha256Hex(rawWebhookBody, "wrong_webhook_secret")
      )
    ).toBe(false);
  });

  it("generates deterministic verifiable orders via SimulatedPaymentProvider", async () => {
    const sim = new SimulatedPaymentProvider({ secret: "test-auth-secret-32-chars-minimum" });

    const created = await sim.createOrder({
      amountMinor: 236_000,
      currency: "INR",
      receipt: "VV-20260401-ABCDEF",
    });

    expect(created.provider).toBe("simulated");
    expect(created.providerOrderId).toMatch(/^sim_order_[0-9a-f]+$/);
    expect(created.simulatedPaymentId).toMatch(/^sim_pay_[0-9a-f]+$/);
    expect(created.simulatedSignature).toBeTruthy();

    expect(
      sim.verifyCheckoutSignature({
        providerOrderId: created.providerOrderId,
        providerPaymentId: created.simulatedPaymentId!,
        signature: created.simulatedSignature!,
      })
    ).toBe(true);

    expect(
      sim.verifyCheckoutSignature({
        providerOrderId: created.providerOrderId,
        providerPaymentId: "sim_pay_forged",
        signature: created.simulatedSignature!,
      })
    ).toBe(false);

    const refund = await sim.refundPayment({
      providerPaymentId: created.simulatedPaymentId!,
      amountMinor: 236_000,
    });
    expect(refund.provider).toBe("simulated");
    expect(refund.refundId).toMatch(/^sim_rfnd_[0-9a-f]+$/);
    expect(refund.status).toBe("processed");
    expect(refund.amountMinor).toBe(236_000);
  });
});

describe("F07 FX Rate Scaling — scaleFxRate & unscaleFxRate", () => {
  it("scales floating-point INR/USD rates by 10,000 and unscales accurately", () => {
    expect(FX_RATE_SCALE).toBe(10_000);
    expect(scaleFxRate(85)).toBe(850_000);
    expect(scaleFxRate(85.25)).toBe(852_500);
    expect(scaleFxRate(83.4567)).toBe(834_567);
    expect(scaleFxRate(84.12346)).toBe(841_235);

    expect(unscaleFxRate(850_000)).toBe(85);
    expect(unscaleFxRate(852_500)).toBe(85.25);
    expect(unscaleFxRate(834_567)).toBe(83.4567);
  });
});
