"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FLOORPLAN_ALLOWED_MIMES, FLOORPLAN_MAX_BYTES } from "@/modules/booking/booking.types";

export interface VastuFloorplanUploaderProps {
  bookingId: string;
  initialKey?: string | null;
  onUploaded: (key: string) => void;
  onCleared?: () => void;
  disabled?: boolean;
  className?: string;
}

const ALLOWED_MIME_SET = new Set<string>(FLOORPLAN_ALLOWED_MIMES);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extractFilenameFromKey(key: string): string {
  const parts = key.split("/");
  return parts[parts.length - 1] || key;
}

function putFileWithProgress(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Storage upload failed (HTTP ${xhr.status}). Please try again.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading floorplan. Please retry."));
    };

    xhr.onabort = () => {
      reject(new Error("Floorplan upload was cancelled."));
    };

    xhr.send(file);
  });
}

export function VastuFloorplanUploader({
  bookingId,
  initialKey = null,
  onUploaded,
  onCleared,
  disabled = false,
  className,
}: VastuFloorplanUploaderProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [uploadedKey, setUploadedKey] = React.useState<string | null>(initialKey);
  const [uploadedMeta, setUploadedMeta] = React.useState<{
    name: string;
    sizeBytes?: number;
    contentType?: string;
  } | null>(initialKey ? { name: extractFilenameFromKey(initialKey) } : null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initialKey && initialKey !== uploadedKey) {
      setUploadedKey(initialKey);
      setUploadedMeta({ name: extractFilenameFromKey(initialKey) });
    }
  }, [initialKey, uploadedKey]);

  async function processFile(file: File) {
    if (disabled || uploading) return;
    setError(null);

    if (!ALLOWED_MIME_SET.has(file.type)) {
      setError("Unsupported file format. Please upload a PDF, JPG, PNG, or WebP floorplan.");
      return;
    }

    if (file.size <= 0 || file.size > FLOORPLAN_MAX_BYTES) {
      setError("Floorplan file must be 10 MB or smaller.");
      return;
    }

    setUploading(true);
    setProgress(5);

    try {
      const presignRes = await fetch(
        `/api/bookings/${encodeURIComponent(bookingId)}/floorplan-upload`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            contentType: file.type,
            sizeBytes: file.size,
          }),
        }
      );

      const presignJson = (await presignRes.json().catch(() => null)) as {
        ok?: boolean;
        uploadUrl?: string;
        presignedUrl?: string;
        url?: string;
        key?: string;
        objectKey?: string;
        vastuFloorplanKey?: string;
        data?: {
          uploadUrl?: string;
          presignedUrl?: string;
          url?: string;
          key?: string;
          objectKey?: string;
        };
        error?: string;
      } | null;

      if (!presignRes.ok) {
        throw new Error(
          presignJson?.error ?? "Could not authorize floorplan upload. Please try again."
        );
      }

      const uploadUrl =
        presignJson?.uploadUrl ??
        presignJson?.presignedUrl ??
        presignJson?.url ??
        presignJson?.data?.uploadUrl ??
        presignJson?.data?.presignedUrl ??
        presignJson?.data?.url;

      const key =
        presignJson?.key ??
        presignJson?.objectKey ??
        presignJson?.vastuFloorplanKey ??
        presignJson?.data?.key ??
        presignJson?.data?.objectKey;

      if (!uploadUrl || !key) {
        throw new Error("Upload service returned an incomplete presigned URL response.");
      }

      setProgress(15);
      await putFileWithProgress(uploadUrl, file, (pct) => {
        setProgress(Math.max(15, pct));
      });

      setUploadedKey(key);
      setUploadedMeta({
        name: file.name,
        sizeBytes: file.size,
        contentType: file.type,
      });
      onUploaded(key);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload Vastu floorplan.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !uploading) {
      setDragActive(true);
    }
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function handleRemove() {
    setUploadedKey(null);
    setUploadedMeta(null);
    setProgress(0);
    setError(null);
    onCleared?.();
  }

  const isPdf =
    uploadedMeta?.contentType === "application/pdf" ||
    uploadedMeta?.name.toLowerCase().endsWith(".pdf");

  return (
    <div className={cn("space-y-3", className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept={FLOORPLAN_ALLOWED_MIMES.join(",")}
        disabled={disabled || uploading}
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Upload Vastu floorplan"
      />

      {uploadedKey && !uploading ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-trust/30 bg-teal-soft/70 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-teal-trust shadow-xs">
              {isPdf ? <FileText className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-ink">
                  {uploadedMeta?.name ?? extractFilenameFromKey(uploadedKey)}
                </p>
                <Badge variant="trust" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Uploaded securely
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                {uploadedMeta?.sizeBytes ? `${formatFileSize(uploadedMeta.sizeBytes)} · ` : ""}
                Encrypted private storage for your Vastu Acharya
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Replace
            </Button>
            {onCleared ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={handleRemove}
                aria-label="Remove uploaded floorplan"
              >
                <Trash2 className="h-3.5 w-3.5 text-red-700" />
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => {
            if (!disabled && !uploading) fileInputRef.current?.click();
          }}
          role="button"
          tabIndex={disabled || uploading ? -1 : 0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !disabled && !uploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
            disabled || uploading
              ? "cursor-not-allowed border-sand-border bg-sand/30 opacity-75"
              : dragActive
                ? "cursor-copy border-saffron bg-saffron-soft/70"
                : "cursor-pointer border-sand-border bg-surface hover:border-saffron/70 hover:bg-saffron-soft/30"
          )}
        >
          {uploading ? (
            <div className="w-full max-w-xs space-y-3">
              <Loader2 className="mx-auto h-7 w-7 animate-spin text-saffron" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  Uploading floorplan securely… {progress}%
                </p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-sand">
                  <div
                    className="h-full rounded-full bg-saffron transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-saffron-soft text-saffron">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-ink">
                Drop your Vastu floorplan here, or{" "}
                <span className="text-saffron underline underline-offset-2">browse files</span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Supports PDF, JPG, PNG, or WebP up to 10 MB · Include North direction arrow if
                available
              </p>
            </>
          )}
        </div>
      )}

      {error ? (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-xs font-medium text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
