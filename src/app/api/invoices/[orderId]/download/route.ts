import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/rbac";
import {
  InvoicingError,
  getInvoiceDownloadUrl,
  getInvoicePdfBuffer,
} from "@/modules/invoicing/invoicing.service";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ orderId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { orderId } = await context.params;
  if (!orderId?.trim()) {
    return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
  }

  const requester = {
    userId: session.user.id,
    role: (session.user as { role?: string | null }).role ?? null,
  };

  const direct = request.nextUrl.searchParams.get("direct") === "1";

  try {
    if (direct) {
      const { pdfBuffer, filename } = await getInvoicePdfBuffer(orderId, requester);
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    const result = await getInvoiceDownloadUrl(orderId, requester);

    if (
      result.mode === "direct" &&
      result.pdfBuffer &&
      request.headers.get("accept")?.includes("application/pdf")
    ) {
      return new NextResponse(new Uint8Array(result.pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${result.filename}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    return NextResponse.json({
      downloadUrl: result.downloadUrl,
      invoiceNumber: result.invoiceNumber,
      expiresInSeconds: result.expiresInSeconds,
    });
  } catch (error) {
    if (error instanceof InvoicingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error(
      "[GET /api/invoices/[orderId]/download] Failed to prepare invoice download:",
      error
    );
    return NextResponse.json(
      { error: "Unable to generate invoice download link right now." },
      { status: 500 }
    );
  }
}
