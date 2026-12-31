import { NextResponse, type NextRequest } from "next/server";
import { resolveCurrencyFromCountry } from "@/lib/utils";

const CURRENCY_COOKIE = "vv_currency";
const REDIRECT_CACHE_PREFIX = "vv:redirect:v1:";

const LEGACY_REDIRECT_PREFIXES = [
  "/product/",
  "/product-category/",
  "/product-tag/",
  "/category/",
  "/tag/",
  "/202",
];

function isLegacyRedirectCandidate(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return LEGACY_REDIRECT_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

async function lookupLegacyRedirect(
  request: NextRequest,
  pathname: string
): Promise<{ targetPath: string; statusCode: number } | null> {
  const normalized = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  // Fast-path: check Upstash Redis REST directly from Edge (<15ms, zero Postgres)
  if (redisUrl && redisToken) {
    try {
      const key = encodeURIComponent(`${REDIRECT_CACHE_PREFIX}${normalized}`);
      const res = await fetch(`${redisUrl.replace(/\/+$/, "")}/get/${key}`, {
        headers: { Authorization: `Bearer ${redisToken}` },
        signal: AbortSignal.timeout(1200),
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (data.result === "__MISS__") return null;
        if (typeof data.result === "string") {
          const parsed = JSON.parse(data.result) as { targetPath?: string; statusCode?: number };
          if (parsed.targetPath) {
            return { targetPath: parsed.targetPath, statusCode: parsed.statusCode ?? 301 };
          }
        }
      }
    } catch {
      // Fall through to Node resolver
    }
  }

  // Cache-miss warm-up via lightweight Node redirect resolver
  try {
    const resolverUrl = new URL("/api/seo/redirect", request.nextUrl.origin);
    resolverUrl.searchParams.set("path", normalized);
    const res = await fetch(resolverUrl.toString(), { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      const json = (await res.json()) as {
        redirect?: { targetPath?: string; statusCode?: number } | null;
      };
      if (json.redirect?.targetPath) {
        return {
          targetPath: json.redirect.targetPath,
          statusCode: json.redirect.statusCode ?? 301,
        };
      }
    }
  } catch {
    // Never block normal request flow
  }

  return null;
}

/**
 * Lightweight Edge Middleware:
 * 1. Resolves legacy WordPress/WooCommerce 301 redirects via Redis-cached lookup (<15ms).
 * 2. Detects visitor country via Cloudflare `CF-IPCountry` (Prod) or Vercel `x-vercel-ip-country` (Staging).
 * 3. Sets `vv_currency` cookie (`INR` for India, `USD` internationally) if not already set.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isLegacyRedirectCandidate(pathname)) {
    const match = await lookupLegacyRedirect(request, pathname);
    if (match) {
      const destination = match.targetPath.startsWith("http")
        ? match.targetPath
        : new URL(match.targetPath, request.nextUrl.origin).toString();
      return NextResponse.redirect(destination, { status: match.statusCode });
    }
  }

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
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|html|xml|txt)$).*)",
  ],
};
