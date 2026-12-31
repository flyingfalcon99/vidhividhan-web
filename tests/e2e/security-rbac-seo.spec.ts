import { expect, test } from "@playwright/test";

test.describe("F17 — Security Headers, RBAC Isolation, Webhooks, SEO & Legacy 301 Redirects", () => {
  test("OWASP HTTP security headers are present on storefront responses", async ({ request }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const headers = res.headers();
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
  });

  test("unauthenticated users are blocked from /account, /admin, /api/admin/*, /api/reports/* & /api/cron/*", async ({
    request,
    page,
  }) => {
    // Page redirects
    await page.goto("/account", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/login");

    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/login");

    // Admin APIs must return 401 unauthenticated
    for (const apiPath of [
      "/api/admin/orders",
      "/api/admin/catalog",
      "/api/admin/coupons",
      "/api/admin/bookings",
      "/api/admin/support",
      "/api/admin/cms/blogs",
      "/api/admin/redirects",
      "/api/admin/reports/gst-csv?year=2026&month=12",
    ]) {
      const res = await request.get(apiPath);
      expect(res.status(), `${apiPath} must reject unauthenticated callers`).toBe(401);
    }

    // Report download endpoint strictly rejects unauthenticated callers
    const rptRes = await request.get("/api/reports/fake-entitlement-id/download");
    expect(rptRes.status()).toBe(401);

    // Cron endpoints reject missing Bearer token when CRON_SECRET is set
    const fxCron = await request.get("/api/cron/fx-sync");
    expect([401, 403]).toContain(fxCron.status());

    const remCron = await request.get("/api/cron/booking-reminders");
    expect([401, 403]).toContain(remCron.status());
  });

  test("health endpoint confirms live Neon Postgres and Upstash Redis connectivity", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const json = (await res.json()) as {
      status: string;
      checks: { database: { status: string }; cache: { status: string } };
    };
    expect(json.status).toBe("ok");
    expect(json.checks.database.status).toBe("ok");
    expect(json.checks.cache.status).toBe("ok");
  });

  test("SEO artifacts: sitemap.xml, robots.txt, JSON-LD & legacy WordPress 301 redirect", async ({
    request,
    page,
  }) => {
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).toContain("/pujas");
    expect(sitemapXml).toContain("/blog");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /admin");
    expect(robotsTxt).toContain("Sitemap:");

    // Verify Organization + Service/Product + FAQ JSON-LD on a Puja PDP
    await page.goto("/pujas/satyanarayan-katha-puja", { waitUntil: "domcontentloaded" });
    const ldScripts = await page.locator('script[type="application/ld+json"]').allInnerTexts();
    expect(ldScripts.length).toBeGreaterThanOrEqual(2);
    const joined = ldScripts.join("\n");
    expect(joined).toContain('"@type":"Organization"');
    expect(joined).toContain('"@type":"Service"');
    expect(joined).toContain('"@type":"BreadcrumbList"');

    // Verify a migrated legacy WooCommerce URL returns HTTP 301
    const redirectRes = await request.get(
      "/product/diwali-special-shree-mahalakshmi-dhanvarsha-anushthan",
      { maxRedirects: 0 }
    );
    expect(redirectRes.status()).toBe(301);
    expect(redirectRes.headers()["location"]).toContain(
      "/pujas/diwali-special-shree-mahalakshmi-dhanvarsha-anushthan"
    );
  });
});
