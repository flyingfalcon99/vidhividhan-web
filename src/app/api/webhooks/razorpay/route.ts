import { NextRequest, NextResponse } from "next/server";
import { CheckoutError, handleRazorpayWebhook } from "@/modules/checkout/checkout.service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";
    const eventIdHeader = request.headers.get("x-razorpay-event-id");

    const result = await handleRazorpayWebhook({
      rawBody,
      signature,
      eventIdHeader,
    });

    return NextResponse.json(
      {
        received: true,
        duplicate: result.duplicate,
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

    console.error("[POST /api/webhooks/razorpay] Webhook processing failed:", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
