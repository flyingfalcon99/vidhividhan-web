import { NextRequest, NextResponse } from "next/server";
import { resolveRedirectForPath } from "@/modules/seo/redirect.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const rawPath = request.nextUrl.searchParams.get("path");
  if (!rawPath) {
    return NextResponse.json({ redirect: null }, { status: 200 });
  }

  try {
    const match = await resolveRedirectForPath(rawPath);
    return NextResponse.json(
      { redirect: match },
      {
        status: 200,
        headers: { "Cache-Control": "private, max-age=60" },
      }
    );
  } catch {
    return NextResponse.json({ redirect: null }, { status: 200 });
  }
}
