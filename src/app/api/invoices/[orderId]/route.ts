import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/rbac";
import {
  InvoicingError,
  getInvoiceByOrderId,
  issueInvoiceForOrderAsRequester,
} from "@/modules/invoicing/invoicing.service";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ orderId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { orderId } = await context.params;
  if (!orderId?.trim()) {
    return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
  }

  try {
    const invoice = await getInvoiceByOrderId(orderId, {
      userId: session.user.id,
      role: (session.user as { role?: string | null }).role ?? null,
    });
    return NextResponse.json({ invoice });
  } catch (error) {
    if (error instanceof InvoicingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[GET /api/invoices/[orderId]] Failed to load invoice:", error);
    return NextResponse.json(
      { error: "Unable to load invoice details right now." },
      { status: 500 }
    );
  }
}

export async function POST(_request: Request, context: RouteContext) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { orderId } = await context.params;
  if (!orderId?.trim()) {
    return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
  }

  try {
    const invoice = await issueInvoiceForOrderAsRequester(orderId, {
      userId: session.user.id,
      role: (session.user as { role?: string | null }).role ?? null,
    });
    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    if (error instanceof InvoicingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("[POST /api/invoices/[orderId]] Failed to issue invoice:", error);
    return NextResponse.json({ error: "Unable to issue invoice right now." }, { status: 500 });
  }
}
