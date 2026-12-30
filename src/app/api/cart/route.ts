import { NextRequest, NextResponse } from "next/server";
import type { SupportedCurrency } from "@/lib/utils";
import { getServerSession } from "@/modules/auth/rbac";
import {
  addCartItem,
  CartError,
  clearCart,
  getCartSummary,
  removeCartItem,
  updateCartItemQuantity,
} from "@/modules/cart/cart.service";
import { addToCartSchema, CART_COOKIE_NAME, updateCartItemSchema } from "@/modules/cart/cart.types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getRequestCurrency(request: NextRequest): SupportedCurrency {
  return request.cookies.get("vv_currency")?.value === "USD" ? "USD" : "INR";
}

function setCartCookie(response: NextResponse, sessionToken: string) {
  response.cookies.set(CART_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  });
}

async function resolveRequestContext(request: NextRequest) {
  const session = await getServerSession();
  const userId = session?.user?.id ?? null;
  const sessionToken = request.cookies.get(CART_COOKIE_NAME)?.value ?? null;
  const currency = getRequestCurrency(request);
  return { userId, sessionToken, currency };
}

function finalizeResponse(
  body: unknown,
  status: number,
  options: {
    userId: string | null;
    incomingSessionToken: string | null;
    newSessionToken?: string | null;
  }
) {
  const response = NextResponse.json(body, { status, headers: NO_STORE_HEADERS });

  if (options.userId && options.incomingSessionToken) {
    response.cookies.delete(CART_COOKIE_NAME);
  } else if (!options.userId && options.newSessionToken) {
    setCartCookie(response, options.newSessionToken);
  }

  return response;
}

export async function GET(request: NextRequest) {
  try {
    const { userId, sessionToken, currency } = await resolveRequestContext(request);
    const summary = await getCartSummary({ userId, sessionToken, currency });
    return finalizeResponse(summary, 200, {
      userId,
      incomingSessionToken: sessionToken,
    });
  } catch (error) {
    if (error instanceof CartError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Unable to load your shopping cart." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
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

  const parsed = addToCartSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid cart item payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const { userId, sessionToken, currency } = await resolveRequestContext(request);
    const result = await addCartItem({
      userId,
      sessionToken,
      itemId: parsed.data.itemId,
      variantId: parsed.data.variantId,
      quantity: parsed.data.quantity,
      currency,
    });

    return finalizeResponse(result.cart, 200, {
      userId,
      incomingSessionToken: sessionToken,
      newSessionToken: result.sessionToken,
    });
  } catch (error) {
    if (error instanceof CartError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to add item to cart." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = updateCartItemSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid quantity update payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const { userId, sessionToken, currency } = await resolveRequestContext(request);
    const summary = await updateCartItemQuantity({
      userId,
      sessionToken,
      cartItemId: parsed.data.cartItemId,
      quantity: parsed.data.quantity,
      currency,
    });

    return finalizeResponse(summary, 200, {
      userId,
      incomingSessionToken: sessionToken,
    });
  } catch (error) {
    if (error instanceof CartError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to update cart item." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, sessionToken, currency } = await resolveRequestContext(request);
    const cartItemId = request.nextUrl.searchParams.get("cartItemId");

    const summary = cartItemId
      ? await removeCartItem({ userId, sessionToken, cartItemId, currency })
      : await clearCart({ userId, sessionToken, currency });

    return finalizeResponse(summary, 200, {
      userId,
      incomingSessionToken: sessionToken,
    });
  } catch (error) {
    if (error instanceof CartError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Unable to modify cart." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
