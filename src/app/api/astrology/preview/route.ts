import { NextRequest, NextResponse } from "next/server";
import { astrologyPreviewSchema } from "@/modules/astrology/astrology.types";
import { AstrologyError, generateChartPreview } from "@/modules/astrology/astrology-report.service";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = astrologyPreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid birth details for astrology preview.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const chart = await generateChartPreview(parsed.data);
    return NextResponse.json(chart, { status: 200 });
  } catch (error) {
    if (error instanceof AstrologyError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[POST /api/astrology/preview] Chart preview failed:", error);
    return NextResponse.json(
      { error: "Unable to generate Vedic chart preview right now." },
      { status: 500 }
    );
  }
}
