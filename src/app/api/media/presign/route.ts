import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRequiredRole } from "@/modules/auth/rbac";
import { getStorageProvider } from "@/lib/adapters/storage.adapter";
import { isR2Configured } from "@/lib/env";

const presignRequestSchema = z.object({
  filename: z.string().min(1).max(160),
  contentType: z.enum(["image/webp", "image/avif", "image/jpeg", "image/png", "application/pdf"]),
  folder: z.enum(["catalog", "cms", "vastu", "invoices"]).default("catalog"),
});

export async function POST(request: Request) {
  const session = await getServerSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session || !hasRequiredRole(role, ["admin", "manager"])) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      { error: "Cloudflare R2 credentials are not configured yet." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = presignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid upload request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const safeFilename = parsed.data.filename.toLowerCase().replace(/[^a-z0-9.\-_]/g, "-");
  const key = `${parsed.data.folder}/${Date.now()}-${safeFilename}`;

  const result = await getStorageProvider().createPresignedUploadUrl({
    key,
    contentType: parsed.data.contentType,
  });

  return NextResponse.json(result, { status: 200 });
}
