import { NextResponse, type NextRequest } from "next/server";
import { resolveCurrencyFromCountry } from "@/lib/utils";

const CURRENCY_COOKIE = "vv_currency";

/**
 * Lightweight Edge Middleware (Zero DB writes):
 * 1. Detects visitor country via Cloudflare `CF-IPCountry` (Prod) or Vercel `x-vercel-ip-country` (Staging).
 * 2. Sets `vv_currency` cookie (`INR` for India, `USD` internationally) only if not already set by user.
 * 3. Phase 5 hook: Legacy WordPress 301 SEO redirects will run here.
 */
export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  const existingCurrency = request.cookies.get(CURRENCY_COOKIE)?.value;
  if (!existingCurrency) {
    const country =
      request.headers.get("cf-ipcountry") ?? request.headers.get("x-vercel-ip-country") ?? "IN";

    const resolved = resolveCurrencyFromCountry(country);

    response.cookies.set(CURRENCY_COOKIE, resolved, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
  }

  return response;
}

export const config = {
  matcher: [
    // Skip Next.js internals, API webhooks/health, and static files
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
