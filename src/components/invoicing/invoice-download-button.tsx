"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Download, ExternalLink, FileText, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { InvoiceType } from "@/db/schema/invoicing";

export interface InvoiceDownloadButtonProps {
  orderId: string;
  invoiceNumber?: string | null;
  invoiceType?: InvoiceType;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

function sanitizePdfFilename(invoiceNumber: string | null | undefined, orderId: string): string {
  const base = invoiceNumber
    ? `Vidhividhan-Invoice-${invoiceNumber.replace(/[^a-zA-Z0-9-]+/g, "-")}`
    : `Vidhividhan-Invoice-${orderId}`;
  return `${base}.pdf`;
}

function openOrDownloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function InvoiceDownloadButton({
  orderId,
  invoiceNumber: initialInvoiceNumber = null,
  invoiceType,
  variant = "outline",
  size = "sm",
  className,
}: InvoiceDownloadButtonProps) {
  const [loading, setLoading] = React.useState(false);
  const [downloaded, setDownloaded] = React.useState(false);
  const [resolvedNumber, setResolvedNumber] = React.useState<string | null>(initialInvoiceNumber);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initialInvoiceNumber) {
      setResolvedNumber(initialInvoiceNumber);
    }
  }, [initialInvoiceNumber]);

  const directUrl = `/api/invoices/${encodeURIComponent(orderId)}/download?direct=1`;
  const buttonText =
    invoiceType === "EXPORT_RECEIPT_USD" ? "Download Export Receipt" : "Download GST Invoice";

  async function handleDownload() {
    if (loading) return;
    setLoading(true);
    setError(null);
    setDownloaded(false);

    try {
      const res = await fetch(`/api/invoices/${encodeURIComponent(orderId)}/download`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });

      const contentType = res.headers.get("content-type") ?? "";

      if (!res.ok) {
        let message: string | null = null;
        if (contentType.includes("application/json")) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: string;
            message?: string;
          } | null;
          message = errJson?.error ?? errJson?.message ?? null;
        }
        throw new Error(
          message ??
            (res.status === 404
              ? "GST invoice is not yet available for this order."
              : "Could not download the GST invoice PDF. Please try again.")
        );
      }

      if (contentType.includes("application/pdf")) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        openOrDownloadUrl(objectUrl, sanitizePdfFilename(resolvedNumber, orderId));
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
        setDownloaded(true);
        return;
      }

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        invoiceNumber?: string;
        downloadUrl?: string;
        signedUrl?: string;
        url?: string;
        data?: {
          invoiceNumber?: string;
          downloadUrl?: string;
          signedUrl?: string;
          url?: string;
        };
      } | null;

      const invNum = json?.invoiceNumber ?? json?.data?.invoiceNumber ?? resolvedNumber;
      if (invNum) setResolvedNumber(invNum);

      const signedUrl =
        json?.downloadUrl ??
        json?.signedUrl ??
        json?.url ??
        json?.data?.downloadUrl ??
        json?.data?.signedUrl ??
        json?.data?.url;

      if (signedUrl) {
        openOrDownloadUrl(signedUrl, sanitizePdfFilename(invNum, orderId));
        setDownloaded(true);
        return;
      }

      // Direct stream fallback (?direct=1)
      openOrDownloadUrl(directUrl, sanitizePdfFilename(invNum, orderId));
      setDownloaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download invoice PDF.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn("inline-flex flex-col items-start gap-2", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {resolvedNumber ? (
          <Badge variant="neutral" className="gap-1 font-mono text-[11px] font-semibold">
            <FileText className="h-3 w-3 text-saffron" />
            {resolvedNumber}
          </Badge>
        ) : null}

        <Button
          type="button"
          variant={variant}
          size={size}
          disabled={loading}
          onClick={() => void handleDownload()}
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Fetching PDF…
            </>
          ) : downloaded ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-trust" />
              Invoice Downloaded
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              {buttonText}
            </>
          )}
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50/90 px-3 py-1.5 text-xs font-medium text-red-800"
        >
          <span className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </span>
          <a
            href={directUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-saffron underline underline-offset-2 hover:text-saffron-hover"
          >
            Open direct PDF
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      ) : null}
    </div>
  );
}
