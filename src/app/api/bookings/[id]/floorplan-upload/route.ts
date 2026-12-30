import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/rbac";
import {
  BookingError,
  createFloorplanUploadUrl,
  type BookingRequester,
} from "@/modules/booking/booking.service";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const session = await getServerSession();
  const role = (session?.user as { role?: string } | undefined)?.role ?? null;
  const headerEmail = request.headers.get("x-booking-email")?.trim() || null;
  const bodyEmail = typeof body.guestEmail === "string" ? body.guestEmail.trim() : null;

  const requester: BookingRequester = {
    userId: session?.user?.id ?? null,
    role,
    email: session?.user?.email ?? headerEmail ?? bodyEmail ?? null,
  };

  if (!requester.userId && !requester.email && !requester.role) {
    return NextResponse.json(
      { error: "Authentication or booking email is required." },
      { status: 401 }
    );
  }

  try {
    const result = await createFloorplanUploadUrl(id, requester, {
      filename: body.filename,
      contentType: body.contentType,
      sizeBytes: body.sizeBytes,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.statusCode });
    }
    console.error("[api/bookings/[id]/floorplan-upload] POST failed:", err);
    return NextResponse.json({ error: "Failed to create floorplan upload URL." }, { status: 500 });
  }
}
