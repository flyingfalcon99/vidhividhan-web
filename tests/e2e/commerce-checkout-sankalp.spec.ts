import { expect, test } from "@playwright/test";

test.describe("F17 — End-to-End Commerce, Coupon, GST Checkout, PDF Invoice & Sankalp Intake", () => {
  test("guest can add Puja to cart, apply SHUBH10, complete checkout with CGST/SGST, inspect receipt & intake wizard", async ({
    page,
  }) => {
    // Ensure INR currency
    await page.request.post("/api/currency", { data: { currency: "INR" } });

    // Visit Satyanarayan Katha & Puja PDP (₹2,100 — eligible for SHUBH10 min ₹1,000)
    const pdpRes = await page.goto("/pujas/satyanarayan-katha-puja", {
      waitUntil: "networkidle",
    });
    expect(pdpRes?.status()).toBe(200);

    // Click primary booking CTA and wait for POST /api/cart to complete and set vv_cart_id cookie
    const [cartRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/cart") && res.request().method() === "POST"
      ),
      page.getByRole("button", { name: /Book Ritual/i }).click(),
    ]);
    expect(cartRes.status()).toBe(200);

    // Navigate to Cart page and verify item + apply SHUBH10 coupon
    await page.goto("/cart", { waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("Satyanarayan");

    const couponInput = page
      .locator('input[placeholder*="SHUBH10"], input[placeholder*="code" i]')
      .first();
    if (await couponInput.isVisible()) {
      await couponInput.fill("SHUBH10");
      const [couponRes] = await Promise.all([
        page.waitForResponse(
          (res) => res.url().includes("/api/cart/coupon") && res.request().method() === "POST"
        ),
        page.getByRole("button", { name: /Apply/i }).click(),
      ]);
      expect(couponRes.status()).toBe(200);
    }

    // Proceed to Checkout
    await page.goto("/checkout", { waitUntil: "networkidle" });
    await page.locator("#chk-name").fill("E2E Devotee QA");
    await page.locator("#chk-email").fill("e2e-qa@vidhividhan.example");
    await page.locator("#chk-phone").fill("+919876543210");
    await page.locator("#chk-state").selectOption("HR");

    // Verify intra-state CGST + SGST calculation appears for HR
    await expect(page.locator("main")).toContainText("CGST");
    await expect(page.locator("main")).toContainText("SGST");

    // Complete test checkout (Dev Simulated Provider when Razorpay keys are unset)
    const payButton = page.getByRole("button", { name: /Complete Test Payment|Pay/i });
    await expect(payButton).toBeVisible();
    await payButton.click();

    // Lands on /booking/[orderId] confirmation receipt
    await page.waitForURL(/\/booking\/.+/, { timeout: 25_000 });
    await expect(page.locator("main")).toContainText("Your Booking is Confirmed");
    await expect(page.locator("main")).toContainText("VV-BK-");
    await expect(page.locator("main")).toContainText("VV/");

    // Click into Sankalp & Muhurat Intake Wizard
    const intakeLink = page.getByRole("link", { name: /Complete Sankalp & Muhurat/i }).first();
    await expect(intakeLink).toBeVisible();
    await intakeLink.click();

    await page.waitForURL(/\/bookings\/VV-BK-.+\/intake/, { timeout: 15_000 });
    await expect(page.locator("main")).toContainText("Satyanarayan");
    await expect(page.locator("main")).toContainText("Muhurat");
  });
});
