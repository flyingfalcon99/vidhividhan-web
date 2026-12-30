import { NextRequest, NextResponse } from "next/server";
import { CART_COOKIE_NAME } from "@/modules/cart/cart.types";
import { CheckoutError, verifyAndCaptureOrder } from "@/modules/checkout/checkout.service";
import { verifyPaymentSchema } from "@/modules/checkout/checkout.types";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid payment verification payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const sessionToken = request.cookies.get(CART_COOKIE_NAME)?.value ?? null;
    const order = await verifyAndCaptureOrder({
      ...parsed.data,
      sessionToken,
    });

    return NextResponse.json(
      {
        ok: true,
        order,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[POST /api/checkout/verify] Failed to verify payment:", error);
    return NextResponse.json(
      { error: "Unable to verify payment right now. Please try again." },
      { status: 500 }
    );
  }
}
