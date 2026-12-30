import { NextRequest, NextResponse } from "next/server";
import type { SupportedCurrency } from "@/lib/utils";
import { getServerSession } from "@/modules/auth/rbac";
import { CART_COOKIE_NAME } from "@/modules/cart/cart.types";
import { CheckoutError, createOrderFromCart } from "@/modules/checkout/checkout.service";
import { createCheckoutSchema } from "@/modules/checkout/checkout.types";

const CURRENCY_COOKIE_NAME = "vv_currency";

function resolveRequestCurrency(request: NextRequest): SupportedCurrency {
  const cookieVal = request.cookies.get(CURRENCY_COOKIE_NAME)?.value?.toUpperCase();
  return cookieVal === "USD" ? "USD" : "INR";
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = createCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid checkout details.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const session = await getServerSession();
    const userId = session?.user?.id ?? null;
    const sessionToken = request.cookies.get(CART_COOKIE_NAME)?.value ?? null;
    const currency = resolveRequestCurrency(request);

    const { order, paymentPayload } = await createOrderFromCart({
      userId,
      sessionToken,
      currency,
      input: parsed.data,
    });

    return NextResponse.json(
      {
        order,
        payment: paymentPayload,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[POST /api/checkout] Failed to create order:", error);
    return NextResponse.json(
      { error: "Unable to initiate checkout right now. Please try again." },
      { status: 500 }
    );
  }
}
