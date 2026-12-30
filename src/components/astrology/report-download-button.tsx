"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Clock, Download, Loader2, Lock } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DigitalEntitlementStatus } from "@/modules/astrology/astrology.types";

export interface ReportDownloadButtonProps {
  entitlementId: string;
  reportTitle?: string;
  entitlementStatus?: DigitalEntitlementStatus;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "") || "vedic-astrology-report";
}

function triggerUrlDownload(url: string, filename?: string) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  if (filename) {
    link.download = filename;
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function ReportDownloadButton({
  entitlementId,
  reportTitle = "Vedic Astrology Report",
  entitlementStatus,
  variant = "primary",
  size = "md",
  className,
}: ReportDownloadButtonProps) {
  const [loading, setLoading] = React.useState(false);
  const [downloaded, setDownloaded] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isLockedStatus = entitlementStatus === "REVOKED" || entitlementStatus === "FAILED";
  const isPendingStatus = entitlementStatus === "PENDING_GENERATION";

  async function handleDownload() {
    if (loading || isLockedStatus) return;

    setLoading(true);
    setError(null);
    setDownloaded(false);

    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(entitlementId)}/download`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      const contentType = res.headers.get("content-type") ?? "";

      if (!res.ok) {
        let apiMessage: string | null = null;
        if (contentType.includes("application/json")) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: string;
            message?: string;
          } | null;
          apiMessage = errJson?.error ?? errJson?.message ?? null;
        }

        if (res.status === 401) {
          throw new Error(
            apiMessage ?? "Please sign in with the account that purchased this report."
          );
        }
        if (res.status === 402 || res.status === 403) {
          throw new Error(
            apiMessage ??
              "This report is currently locked. Complete order payment to unlock PDF download."
          );
        }
        if (res.status === 409) {
          throw new Error(
            apiMessage ??
              "Your sacred PDF report is still being prepared. Please try again in a moment."
          );
        }

        throw new Error(
          apiMessage ?? "Could not fetch the report download link. Please try again."
        );
      }

      if (contentType.includes("application/pdf")) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        triggerUrlDownload(objectUrl, `${sanitizeFilename(reportTitle)}.pdf`);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
        setDownloaded(true);
        return;
      }

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        downloadUrl?: string;
        signedUrl?: string;
        url?: string;
        data?: { downloadUrl?: string; signedUrl?: string; url?: string };
        error?: string;
      } | null;

      const signedUrl =
        json?.downloadUrl ??
        json?.signedUrl ??
        json?.url ??
        json?.data?.downloadUrl ??
        json?.data?.signedUrl ??
        json?.data?.url;

      if (!signedUrl) {
        throw new Error(
          json?.error ?? "Download link was not returned by the server. Please retry."
        );
      }

      triggerUrlDownload(signedUrl, `${sanitizeFilename(reportTitle)}.pdf`);
      setDownloaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to download report PDF.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn("inline-flex flex-col items-start gap-2", className)}>
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={loading || isLockedStatus}
        onClick={() => void handleDownload()}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Preparing Secure PDF…
          </>
        ) : isLockedStatus ? (
          <>
            <Lock className="h-4 w-4" />
            {entitlementStatus === "REVOKED" ? "Report Locked" : "Generation Failed"}
          </>
        ) : isPendingStatus ? (
          <>
            <Clock className="h-4 w-4" />
            Check &amp; Download PDF
          </>
        ) : downloaded ? (
          <>
            <CheckCircle2 className="h-4 w-4" />
            Download Started
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            Download Report PDF
          </>
        )}
      </Button>

      {error ? (
        <div
          role="alert"
          className="flex max-w-md items-start gap-1.5 rounded-lg border border-red-200 bg-red-50/90 px-3 py-2 text-xs font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
