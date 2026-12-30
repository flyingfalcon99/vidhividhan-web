import crypto from "node:crypto";
import * as React from "react";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  CHART_STYLES,
  digitalEntitlement,
  type BirthDetailsSnapshot,
  type ChartStyle,
  type DigitalEntitlementStatus,
} from "@/db/schema/booking";
import { catalogItem, type CatalogArchetypeMeta } from "@/db/schema/catalog";
import { order, orderItem, type OrderStatus } from "@/db/schema/commerce";
import { ReportReadyEmail } from "@/emails/report-ready-email";
import { getAstrologyProvider } from "@/lib/adapters/astrology.adapter";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { getStorageProvider } from "@/lib/adapters/storage.adapter";
import { getEnv, isR2Configured } from "@/lib/env";
import { hasRequiredRole } from "@/modules/auth/rbac";
import type {
  AstrologyChartInput,
  AstrologyChartResult,
  DigitalEntitlementDto,
} from "./astrology.types";
import { renderAstrologyReportPdfBuffer } from "./report-pdf";

export const PAID_ORDER_STATUSES: readonly OrderStatus[] = ["PAID", "PROCESSING", "FULFILLED"];
export const ENTITLEMENT_STAFF_ROLES = ["admin", "manager"] as const;

const ENTITLEMENT_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

const DEFAULT_BIRTH_SNAPSHOT: BirthDetailsSnapshot = {
  dob: "1990-01-01",
  tob: "06:00",
  pob: "New Delhi, India",
  timezone: "Asia/Kolkata",
};

export class AstrologyError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 400, code = "ASTROLOGY_ERROR") {
    super(message);
    this.name = "AstrologyError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Commercial readiness guard preventing unpublished or unapproved draft astrology reports
 * from entering cart or checkout flows.
 */
export function assertAstrologyReportPurchasable(item: {
  archetype: string;
  published: boolean;
  archetypeMeta?: CatalogArchetypeMeta | null;
}): void {
  if (item.archetype !== "ASTROLOGY_REPORT") {
    return;
  }

  if (!item.published || item.archetypeMeta?.commercialApproved === false) {
    throw new AstrologyError(
      "This astrology report is currently a draft and not available for purchase.",
      403,
      "REPORT_DRAFT_BLOCKED"
    );
  }
}

export interface EvaluateEntitlementAccessInput {
  entitlementUserId: string | null;
  entitlementStatus: DigitalEntitlementStatus;
  orderStatus: OrderStatus | string;
  requester: {
    userId: string;
    role?: string | null;
  };
}

/**
 * Pure strict entitlement access gate verifying ownership/staff role, paid parent order,
 * and READY report status prior to presigning any private R2 download URL.
 */
export function evaluateEntitlementDownloadAccess(input: EvaluateEntitlementAccessInput): void {
  const isOwner = Boolean(
    input.entitlementUserId && input.entitlementUserId === input.requester.userId
  );
  const isStaff = hasRequiredRole(input.requester.role, ENTITLEMENT_STAFF_ROLES);

  if (!isOwner && !isStaff) {
    throw new AstrologyError(
      "You do not have permission to download this astrology report.",
      403,
      "FORBIDDEN"
    );
  }

  if (!(PAID_ORDER_STATUSES as readonly string[]).includes(input.orderStatus)) {
    throw new AstrologyError(
      "This astrology report cannot be downloaded until the parent order is paid.",
      403,
      "ORDER_NOT_PAID"
    );
  }

  if (input.entitlementStatus !== "READY") {
    const message =
      input.entitlementStatus === "REVOKED"
        ? "This astrology report entitlement has been revoked."
        : input.entitlementStatus === "FAILED"
          ? "Report generation failed. Please contact Vidhividhan support."
          : "Your astrology report is still being generated. Please try again shortly.";
    throw new AstrologyError(message, 409, "REPORT_NOT_READY");
  }
}

/**
 * Generates an interactive D1/D9/D10 Vedic chart preview via the configured astrology adapter.
 */
export async function generateChartPreview(
  input: AstrologyChartInput
): Promise<AstrologyChartResult> {
  return getAstrologyProvider().generateVedicChart(input);
}

function generateEntitlementCode(): string {
  const yy = String(new Date().getUTCFullYear()).slice(-2);
  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    const byte = bytes[i] ?? 0;
    suffix += ENTITLEMENT_CODE_ALPHABET[byte % ENTITLEMENT_CODE_ALPHABET.length] ?? "A";
  }
  return `VV-RPT-${yy}${suffix}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(obj: Record<string, unknown>, key: string): string | undefined {
  const raw = obj[key];
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : undefined;
}

function readFiniteNumber(obj: Record<string, unknown>, key: string): number | undefined {
  const raw = obj[key];
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim().length > 0) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function extractBirthInputAndStyle(
  itemMeta: Record<string, unknown> | null,
  fallbackStyle?: ChartStyle
): {
  birthInput: BirthDetailsSnapshot;
  chartStyle: ChartStyle;
  devoteeName?: string;
} {
  const meta = isRecord(itemMeta) ? itemMeta : {};
  const nested = isRecord(meta.birthInput)
    ? meta.birthInput
    : isRecord(meta.birthDetails)
      ? meta.birthDetails
      : isRecord(meta.astrologyData)
        ? meta.astrologyData
        : meta;

  const dobRaw = readString(nested, "dob") ?? readString(meta, "dob");
  const tobRaw = readString(nested, "tob") ?? readString(meta, "tob");
  const pobRaw = readString(nested, "pob") ?? readString(meta, "pob");
  const timezoneRaw = readString(nested, "timezone") ?? readString(meta, "timezone");
  const latitude = readFiniteNumber(nested, "latitude") ?? readFiniteNumber(meta, "latitude");
  const longitude = readFiniteNumber(nested, "longitude") ?? readFiniteNumber(meta, "longitude");

  const dob = dobRaw && /^\d{4}-\d{2}-\d{2}$/.test(dobRaw) ? dobRaw : DEFAULT_BIRTH_SNAPSHOT.dob;
  const tob = tobRaw && /^\d{2}:\d{2}$/.test(tobRaw) ? tobRaw : DEFAULT_BIRTH_SNAPSHOT.tob;
  const pob = pobRaw ?? DEFAULT_BIRTH_SNAPSHOT.pob;
  const timezone = timezoneRaw ?? DEFAULT_BIRTH_SNAPSHOT.timezone;

  const rawStyle = (
    readString(nested, "chartStyle") ??
    readString(meta, "chartStyle") ??
    fallbackStyle ??
    "NORTH_INDIAN"
  ).toUpperCase();
  const chartStyle: ChartStyle = (CHART_STYLES as readonly string[]).includes(rawStyle)
    ? (rawStyle as ChartStyle)
    : "NORTH_INDIAN";

  const devoteeName =
    readString(nested, "fullName") ??
    readString(meta, "fullName") ??
    readString(meta, "devoteeName");

  return {
    birthInput: {
      dob,
      tob,
      pob,
      timezone,
      ...(latitude !== undefined ? { latitude } : {}),
      ...(longitude !== undefined ? { longitude } : {}),
    },
    chartStyle,
    devoteeName,
  };
}

function toDigitalEntitlementDto(params: {
  row: typeof digitalEntitlement.$inferSelect;
  orderNumber: string;
  orderStatus: string;
  reportTitle: string;
}): DigitalEntitlementDto {
  const { row, orderNumber, orderStatus, reportTitle } = params;
  return {
    id: row.id,
    entitlementCode: row.entitlementCode,
    orderId: row.orderId,
    orderNumber,
    orderStatus,
    reportTitle,
    reportType: row.reportType,
    chartStyle: row.chartStyle,
    status: row.status,
    birthInputSnapshot: row.birthInputSnapshot ?? null,
    providerName: row.providerName,
    providerMode: row.providerMode,
    downloadCount: row.downloadCount,
    lastDownloadedAt: row.lastDownloadedAt ? row.lastDownloadedAt.toISOString() : null,
    generatedAt: row.generatedAt ? row.generatedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Idempotently provisions Digital Entitlements, generates Vedic charts + branded PDFs,
 * uploads them to private Cloudflare R2 storage, and emails the devotee when ready.
 */
export async function provisionEntitlementsForOrder(
  orderId: string
): Promise<DigitalEntitlementDto[]> {
  const db = getDb();

  const [orderRow] = await db.select().from(order).where(eq(order.id, orderId)).limit(1);
  if (!orderRow) {
    return [];
  }

  if (!(PAID_ORDER_STATUSES as readonly string[]).includes(orderRow.status)) {
    return [];
  }

  const reportOrderItems = await db
    .select()
    .from(orderItem)
    .where(and(eq(orderItem.orderId, orderRow.id), eq(orderItem.archetype, "ASTROLOGY_REPORT")));

  if (reportOrderItems.length === 0) {
    return [];
  }

  const catalogIds = Array.from(new Set(reportOrderItems.map((i) => i.itemId)));
  const catalogRows =
    catalogIds.length > 0
      ? await db.select().from(catalogItem).where(inArray(catalogItem.id, catalogIds))
      : [];
  const catalogById = new Map(catalogRows.map((c) => [c.id, c]));

  const provider = getAstrologyProvider();
  const appUrl = getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const results: DigitalEntitlementDto[] = [];

  for (const item of reportOrderItems) {
    const catalogRow = catalogById.get(item.itemId);
    const catalogMeta = catalogRow?.archetypeMeta ?? null;
    const { birthInput, chartStyle, devoteeName } = extractBirthInputAndStyle(
      item.itemMeta,
      catalogMeta?.defaultChartStyle
    );
    const reportType = catalogMeta?.reportType ?? "JANAM_KUNDLI";
    const resolvedDevoteeName = devoteeName ?? orderRow.customerName;

    // Idempotent insert guarded by unique constraint on order_item_id
    await db
      .insert(digitalEntitlement)
      .values({
        id: crypto.randomUUID(),
        entitlementCode: generateEntitlementCode(),
        orderId: orderRow.id,
        orderItemId: item.id,
        userId: orderRow.userId,
        catalogItemId: catalogRow?.id ?? null,
        archetype: "ASTROLOGY_REPORT",
        reportType,
        chartStyle,
        birthInputSnapshot: birthInput,
        providerName: provider.name,
        providerMode: provider.mode,
        status: "PENDING_GENERATION",
      })
      .onConflictDoNothing({ target: digitalEntitlement.orderItemId });

    const [entitlement] = await db
      .select()
      .from(digitalEntitlement)
      .where(eq(digitalEntitlement.orderItemId, item.id))
      .limit(1);

    if (!entitlement) {
      continue;
    }

    // Already provisioned and ready — skip duplicate chart generation & email delivery
    if (entitlement.status === "READY" && (entitlement.pdfR2Key || !isR2Configured())) {
      results.push(
        toDigitalEntitlementDto({
          row: entitlement,
          orderNumber: orderRow.orderNumber,
          orderStatus: orderRow.status,
          reportTitle: item.title,
        })
      );
      continue;
    }

    try {
      const effectiveBirthInput = entitlement.birthInputSnapshot ?? birthInput;
      const effectiveChartStyle = entitlement.chartStyle ?? chartStyle;

      const chart = await provider.generateVedicChart({
        fullName: resolvedDevoteeName,
        dob: effectiveBirthInput.dob,
        tob: effectiveBirthInput.tob,
        pob: effectiveBirthInput.pob,
        timezone: effectiveBirthInput.timezone,
        latitude: effectiveBirthInput.latitude,
        longitude: effectiveBirthInput.longitude,
        chartStyle: effectiveChartStyle,
      });

      const pdfBuffer = await renderAstrologyReportPdfBuffer({
        entitlementCode: entitlement.entitlementCode,
        reportTitle: item.title,
        devoteeName: resolvedDevoteeName,
        birthInput: effectiveBirthInput,
        chart,
      });

      let pdfR2Key = entitlement.pdfR2Key;
      if (isR2Configured()) {
        const targetKey = `private/reports/${orderRow.userId ?? "guest"}/${entitlement.entitlementCode}.pdf`;
        const uploaded = await getStorageProvider().uploadBuffer({
          key: targetKey,
          body: pdfBuffer,
          contentType: "application/pdf",
          cacheControl: "private, no-store",
        });
        pdfR2Key = uploaded.key;
      }

      const now = new Date();
      const [updated] = await db
        .update(digitalEntitlement)
        .set({
          providerName: chart.provider,
          providerMode: chart.mode,
          status: "READY",
          chartDataSnapshot: chart as unknown as Record<string, unknown>,
          pdfR2Key,
          generatedAt: now,
          updatedAt: now,
        })
        .where(eq(digitalEntitlement.id, entitlement.id))
        .returning();

      const finalRow = updated ?? entitlement;

      // Non-fatal transactional email notification with Resend idempotency key
      if (orderRow.customerEmail) {
        try {
          await sendEmail({
            to: orderRow.customerEmail,
            subject: `Your ${item.title} (${finalRow.entitlementCode}) is Ready`,
            react: React.createElement(ReportReadyEmail, {
              devoteeName: resolvedDevoteeName,
              reportTitle: item.title,
              entitlementCode: finalRow.entitlementCode,
              ascendant: chart.ascendant,
              moonSign: chart.moonSign,
              nakshatra: chart.nakshatra,
              chartStyle: chart.chartStyle,
              reportsUrl: `${appUrl}/account/reports`,
            }),
            text: `Namaste ${resolvedDevoteeName}, your ${item.title} (${finalRow.entitlementCode}) is ready. Ascendant: ${chart.ascendant}, Moon Sign: ${chart.moonSign}, Nakshatra: ${chart.nakshatra}. Download it at ${appUrl}/account/reports`,
            idempotencyKey: `report-ready-${finalRow.entitlementCode}`,
          });
        } catch (emailErr) {
          console.error(
            `[provisionEntitlementsForOrder] Non-fatal email failure for ${finalRow.entitlementCode}:`,
            emailErr
          );
        }
      }

      results.push(
        toDigitalEntitlementDto({
          row: finalRow,
          orderNumber: orderRow.orderNumber,
          orderStatus: orderRow.status,
          reportTitle: item.title,
        })
      );
    } catch (err) {
      console.error(
        `[provisionEntitlementsForOrder] Failed generating report ${entitlement.entitlementCode}:`,
        err
      );
      const [failedRow] = await db
        .update(digitalEntitlement)
        .set({
          status: "FAILED",
          updatedAt: new Date(),
        })
        .where(eq(digitalEntitlement.id, entitlement.id))
        .returning();

      results.push(
        toDigitalEntitlementDto({
          row: failedRow ?? { ...entitlement, status: "FAILED" },
          orderNumber: orderRow.orderNumber,
          orderStatus: orderRow.status,
          reportTitle: item.title,
        })
      );
    }
  }

  return results;
}

/**
 * Lists all digital astrology report entitlements owned by a user, newest first.
 */
export async function listUserEntitlements(userId: string): Promise<DigitalEntitlementDto[]> {
  const db = getDb();

  const rows = await db
    .select({
      entitlement: digitalEntitlement,
      orderNumber: order.orderNumber,
      orderStatus: order.status,
      reportTitle: orderItem.title,
    })
    .from(digitalEntitlement)
    .innerJoin(order, eq(digitalEntitlement.orderId, order.id))
    .innerJoin(orderItem, eq(digitalEntitlement.orderItemId, orderItem.id))
    .where(eq(digitalEntitlement.userId, userId))
    .orderBy(desc(digitalEntitlement.createdAt));

  return rows.map((r) =>
    toDigitalEntitlementDto({
      row: r.entitlement,
      orderNumber: r.orderNumber,
      orderStatus: r.orderStatus,
      reportTitle: r.reportTitle,
    })
  );
}

/**
 * Strict Entitlement Gate:
 * Verifies ownership/staff role, paid parent order, and READY report status,
 * increments download metrics, and mints a short-lived 300s presigned R2 download URL.
 */
export async function getEntitledReportDownload(
  entitlementId: string,
  requester: { userId: string; role: string }
): Promise<{
  downloadUrl: string;
  entitlementCode: string;
  expiresInSeconds: number;
}> {
  const db = getDb();

  const [row] = await db
    .select({
      entitlement: digitalEntitlement,
      orderStatus: order.status,
    })
    .from(digitalEntitlement)
    .innerJoin(order, eq(digitalEntitlement.orderId, order.id))
    .where(eq(digitalEntitlement.id, entitlementId))
    .limit(1);

  if (!row) {
    throw new AstrologyError(
      "Astrology report entitlement not found.",
      404,
      "ENTITLEMENT_NOT_FOUND"
    );
  }

  evaluateEntitlementDownloadAccess({
    entitlementUserId: row.entitlement.userId,
    entitlementStatus: row.entitlement.status,
    orderStatus: row.orderStatus,
    requester,
  });

  if (!isR2Configured()) {
    throw new AstrologyError(
      "Report storage is not configured in this environment.",
      503,
      "STORAGE_NOT_CONFIGURED"
    );
  }

  if (!row.entitlement.pdfR2Key) {
    throw new AstrologyError(
      "The report PDF file is not yet available for download.",
      409,
      "REPORT_NOT_READY"
    );
  }

  const signed = await getStorageProvider().createPresignedDownloadUrl({
    key: row.entitlement.pdfR2Key,
    expiresInSeconds: 300,
    downloadFilename: `${row.entitlement.entitlementCode}.pdf`,
  });

  const now = new Date();
  await db
    .update(digitalEntitlement)
    .set({
      downloadCount: sql`${digitalEntitlement.downloadCount} + 1`,
      lastDownloadedAt: now,
      updatedAt: now,
    })
    .where(eq(digitalEntitlement.id, row.entitlement.id));

  return {
    downloadUrl: signed.downloadUrl,
    entitlementCode: row.entitlement.entitlementCode,
    expiresInSeconds: signed.expiresInSeconds,
  };
}
