import { NextRequest, NextResponse } from "next/server";
import { getCatalogItemBySlug, getRelatedCatalogItems } from "@/modules/catalog/catalog.service";

const CACHE_CONTROL_HEADER = "public, s-maxage=60, stale-while-revalidate=300";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const normalizedSlug = slug.trim();

  if (!normalizedSlug) {
    return NextResponse.json({ error: "Catalog item not found" }, { status: 404 });
  }

  const item = await getCatalogItemBySlug(normalizedSlug);
  if (!item) {
    return NextResponse.json({ error: "Catalog item not found" }, { status: 404 });
  }

  const related = await getRelatedCatalogItems(
    {
      id: item.id,
      archetype: item.archetype,
      categorySlug: item.categorySlug,
    },
    3
  );

  return NextResponse.json(
    {
      item,
      related,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": CACHE_CONTROL_HEADER,
      },
    }
  );
}
