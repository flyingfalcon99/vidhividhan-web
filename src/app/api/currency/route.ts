import { NextResponse } from "next/server";
import { z } from "zod";
import { CURRENCY_COOKIE_NAME } from "@/modules/currency/fx.service";

const setCurrencySchema = z.object({
  currency: z.enum(["INR", "USD"]),
});

const CURRENCY_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = setCurrencySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid currency. Expected 'INR' or 'USD'.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { currency } = parsed.data;
  const response = NextResponse.json({ ok: true, currency }, { status: 200 });

  response.cookies.set(CURRENCY_COOKIE_NAME, currency, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CURRENCY_COOKIE_MAX_AGE_SECONDS,
  });

  return response;
}
