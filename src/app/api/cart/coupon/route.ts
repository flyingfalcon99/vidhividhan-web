import { NextRequest, NextResponse } from "next/server";
import type { SupportedCurrency } from "@/lib/utils";
import { getServerSession } from "@/modules/auth/rbac";
import { applyCouponToCart, CartError, removeCouponFromCart } from "@/modules/cart/cart.service";
import { applyCouponSchema, CART_COOKIE_NAME } from "@/modules/cart/cart.types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

async function resolveRequestContext(request: NextRequest) {
  const session = await getServerSession();
  const userId = session?.user?.id ?? null;
  const sessionToken = request.cookies.get(CART_COOKIE_NAME)?.value ?? null;
  const currency: SupportedCurrency =
    request.cookies.get("vv_currency")?.value === "USD" ? "USD" : "INR";
  return { userId, sessionToken, currency };
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = applyCouponSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid coupon code." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const { userId, sessionToken, currency } = await resolveRequestContext(request);
    const result = await applyCouponToCart({
      userId,
      sessionToken,
      code: parsed.data.code,
      currency,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, cart: result.cart },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const response = NextResponse.json(result.cart, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
    if (userId && sessionToken) {
      response.cookies.delete(CART_COOKIE_NAME);
    }
    return response;
  } catch (error) {
    if (error instanceof CartError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to apply coupon right now." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, sessionToken, currency } = await resolveRequestContext(request);
    const summary = await removeCouponFromCart({
      userId,
      sessionToken,
      currency,
    });

    const response = NextResponse.json(summary, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
    if (userId && sessionToken) {
      response.cookies.delete(CART_COOKIE_NAME);
    }
    return response;
  } catch (error) {
    if (error instanceof CartError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to remove coupon right now." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
