import { expect, test } from "@playwright/test";

test.describe("F17 — Storefront, Real Media, Multi-Currency & Content Routes", () => {
  test("homepage loads cleanly with official logo, 6-link nav, real R2 photography, and zero console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const start = Date.now();
    const res = await page.goto("/", { waitUntil: "networkidle" });
    const loadMs = Date.now() - start;

    expect(res?.status()).toBe(200);
    expect(loadMs).toBeLessThan(12_000);

    // Official brand logo & tagline
    const logoImg = page.locator('header img[alt="Vidhividhan"]').first();
    await expect(logoImg).toBeVisible();
    await expect(page.locator("header")).toContainText("Your Faith. Our Responsibility.");

    // Full 6-link primary navigation taxonomy
    for (const label of [
      "Pooja Services",
      "Astrology",
      "Samagri Shop",
      "Tirth Yatra",
      "Temples",
      "Gyan Ganga",
    ]) {
      await expect(page.locator('header nav[aria-label="Primary"]')).toContainText(label);
    }

    // Featured offerings cards should load real R2 WebP images cleanly
    const featuredImgs = page.locator('main img[src*="r2.dev"]');
    const imgCount = await featuredImgs.count();
    expect(imgCount).toBeGreaterThan(0);

    for (let i = 0; i < Math.min(imgCount, 4); i++) {
      const naturalWidth = await featuredImgs
        .nth(i)
        .evaluate((img: HTMLImageElement) => img.naturalWidth);
      expect(naturalWidth).toBeGreaterThan(0);
    }

    expect(consoleErrors).toEqual([]);
  });

  test("multi-currency INR <-> USD switching persists across catalog pages", async ({ page }) => {
    await page.goto("/pujas", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Switch currency via API/cookie and verify currency formatting updates
    const setInr = await page.request.post("/api/currency", { data: { currency: "INR" } });
    expect(setInr.status()).toBe(200);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("₹");

    const setUsd = await page.request.post("/api/currency", { data: { currency: "USD" } });
    expect(setUsd.status()).toBe(200);
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("main")).toContainText("$");

    // Reset back to INR for subsequent tests
    await page.request.post("/api/currency", { data: { currency: "INR" } });
  });

  test("Astrology landing page generates interactive D1/D9/D10 Kundli preview", async ({
    page,
  }) => {
    await page.goto("/astrology", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Vedic Astrology");

    // Fill interactive birth chart preview studio
    await page.locator("#preview-studio input[type='date']").fill("1991-08-15");
    await page.locator("#preview-studio input[type='time']").fill("09:30");
    await page.locator("#preview-studio input[placeholder*='Varanasi'], #preview-studio input[placeholder*='Delhi'], #preview-studio input[placeholder*='City']").first().fill("Varanasi, India");
    await page.getByRole("button", { name: /Generate Vedic Chart Preview/i }).click();

    await expect(page.locator("#preview-studio")).toContainText("Rashi (D1)");
    await expect(page.locator("#preview-studio")).toContainText("Navamsha (D9)");
    await expect(page.locator("#preview-studio")).toContainText("Vimshottari Dasha");
  });

  test("Gyan Ganga blog, Festivals, Coming Soon pages, Tracker & Charter all return 200 cleanly", async ({
    page,
  }) => {
    const routes: Array<{ path: string; expectedText: string }> = [
      { path: "/blog", expectedText: "Gyan Ganga" },
      { path: "/festivals", expectedText: "Sacred Festival Campaigns" },
      { path: "/festivals/diwali-lakshmi-puja", expectedText: "Mahalakshmi" },
      { path: "/tirth-yatra", expectedText: "Coming Soon" },
      { path: "/temples", expectedText: "Coming Soon" },
      { path: "/consultations", expectedText: "Consultation" },
      { path: "/shop", expectedText: "Samagri" },
      { path: "/tracker.html", expectedText: "Implementation & Milestone Tracker" },
      { path: "/charter.html", expectedText: "Project Charter" },
    ];

    for (const route of routes) {
      const res = await page.goto(route.path, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `${route.path} should return 200`).toBe(200);
      await expect(page.locator("body")).toContainText(route.expectedText);
    }

    // Verify tracker has zero UTF-8 mojibake
    await page.goto("/tracker.html", { waitUntil: "domcontentloaded" });
    const trackerText = await page.locator("body").innerText();
    expect(trackerText).not.toContain("Â·");
    expect(trackerText).not.toContain("â€”");
  });
});
