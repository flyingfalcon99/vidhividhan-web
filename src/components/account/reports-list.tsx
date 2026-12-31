"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, FileText, MapPin, Sparkles, Star } from "lucide-react";
import { ReportDownloadButton } from "@/components/astrology/report-download-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type {
  DigitalEntitlementDto,
  DigitalEntitlementStatus,
} from "@/modules/astrology/astrology.types";

export interface ReportsListProps {
  entitlements: DigitalEntitlementDto[];
}

function getEntitlementBadge(status: DigitalEntitlementStatus): {
  label: string;
  variant: "saffron" | "trust" | "neutral" | "dark";
} {
  switch (status) {
    case "READY":
      return { label: "Ready to Download", variant: "trust" };
    case "PENDING_GENERATION":
      return { label: "Generating PDF", variant: "saffron" };
    case "FAILED":
      return { label: "Generation Issue", variant: "neutral" };
    case "REVOKED":
      return { label: "Access Revoked", variant: "neutral" };
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function ReportsList({ entitlements }: ReportsListProps) {
  if (entitlements.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron-soft text-saffron">
          <Star className="h-6 w-6" />
        </div>
        <CardTitle className="mt-4">No Astrology Reports Yet</CardTitle>
        <CardDescription className="mx-auto mt-1.5 max-w-md">
          Try our free interactive D1/D9/D10 Kundli preview or purchase a detailed Vedic Astrology
          PDF report to unlock instant encrypted downloads here.
        </CardDescription>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/astrology/preview"
            className="inline-flex items-center gap-1.5 rounded-lg bg-saffron px-4 py-2.5 text-sm font-semibold text-white hover:bg-saffron-hover"
          >
            <Sparkles className="h-4 w-4" />
            Try Free Kundli Preview
          </Link>
          <Link
            href="/consultations"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:border-saffron hover:text-saffron"
          >
            Explore Astrology Reports
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {entitlements.map((report) => {
        const badge = getEntitlementBadge(report.status);
        const birth = report.birthInputSnapshot;

        return (
          <Card key={report.id} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                  <Badge variant="neutral">
                    {report.chartStyle === "SOUTH_INDIAN"
                      ? "South Indian Chart"
                      : "North Indian Chart"}
                  </Badge>
                  <span className="font-mono text-xs font-semibold text-ink-muted">
                    {report.entitlementCode}
                  </span>
                </div>

                <h3 className="font-serif text-lg font-bold text-ink sm:text-xl">
                  {report.reportTitle}
                </h3>

                <p className="text-xs text-ink-muted">
                  Order #{report.orderNumber} · Generated{" "}
                  {formatDate(report.generatedAt ?? report.createdAt)}
                  {report.downloadCount > 0
                    ? ` · Downloaded ${report.downloadCount} ${report.downloadCount === 1 ? "time" : "times"}`
                    : ""}
                </p>

                {birth ? (
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-sand-border/80 bg-canvas/70 px-3.5 py-2.5 text-xs text-ink">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-saffron" />
                      <strong>DOB:</strong> {birth.dob} at {birth.tob} ({birth.timezone})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-saffron" />
                      <strong>POB:</strong> {birth.pob}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <ReportDownloadButton
                  entitlementId={report.id}
                  reportTitle={report.reportTitle}
                  entitlementStatus={report.status}
                  variant="primary"
                  size="sm"
                />
                <Link
                  href={`/booking/${encodeURIComponent(report.orderId)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-saffron"
                >
                  <FileText className="h-3.5 w-3.5" />
                  View Order Receipt
                </Link>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
