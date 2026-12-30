import { NextRequest, NextResponse } from "next/server";
import { listCatalogItems, listCategories } from "@/modules/catalog/catalog.service";
import { catalogQuerySchema } from "@/modules/catalog/catalog.types";

const CACHE_CONTROL_HEADER = "public, s-maxage=60, stale-while-revalidate=300";

const QUERY_PARAM_KEYS = [
  "archetype",
  "category",
  "goal",
  "deity",
  "q",
  "sort",
  "featured",
  "limit",
  "offset",
] as const;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rawParams: Record<string, string> = {};

  for (const key of QUERY_PARAM_KEYS) {
    const value = searchParams.get(key);
    if (value !== null && value !== "") {
      rawParams[key] = value;
    }
  }

  const parsed = catalogQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid catalog query parameters",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const [{ items, total, query }, categories] = await Promise.all([
    listCatalogItems(parsed.data),
    listCategories(parsed.data.archetype),
  ]);

  return NextResponse.json(
    {
      items,
      total,
      query,
      categories,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": CACHE_CONTROL_HEADER,
      },
    }
  );
}
