import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/modules/auth/rbac";
import {
  getUserWishlistItemIds,
  listUserWishlist,
  toggleWishlistItem,
} from "@/modules/cart/wishlist.service";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const toggleWishlistSchema = z.object({
  itemId: z.string().min(1),
});

export async function GET() {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id ?? null;

    if (!userId) {
      return NextResponse.json(
        { itemIds: [], items: [] },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const items = await listUserWishlist(userId);
    const itemIds = items.map((item) => item.itemId);

    return NextResponse.json({ itemIds, items }, { status: 200, headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved wishlist items." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  const userId = session?.user?.id ?? null;

  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in to save offerings to your wishlist." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = toggleWishlistSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid itemId is required." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await toggleWishlistItem(userId, parsed.data.itemId);
    const itemIds = await getUserWishlistItemIds(userId);

    return NextResponse.json(
      { saved: result.saved, itemIds },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update wishlist right now.";
    const status = message.toLowerCase().includes("not found") ? 404 : 500;
    return NextResponse.json({ error: message }, { status, headers: NO_STORE_HEADERS });
  }
}
