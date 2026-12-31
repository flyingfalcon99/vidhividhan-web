"use client";

import * as React from "react";
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Link2,
  Loader2,
  Mail,
  Radio,
  UploadCloud,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { RitualBookingStatus } from "@/db/schema/booking";
import type { DeliverableKind } from "@/db/schema/operations";
import type { RitualDeliverableDto, RitualOpsBookingDto } from "@/modules/admin/ritual-ops.service";

export interface DeliverableUploaderProps {
  bookingId: string;
  bookingCode: string;
  currentStatus: RitualBookingStatus;
  existingDeliverables: RitualDeliverableDto[];
  canDirectUpload?: boolean;
  onUploaded?: (result: {
    deliverable: RitualDeliverableDto;
    booking: RitualOpsBookingDto;
    emailSent: boolean;
  }) => void;
}

const KIND_OPTIONS: Array<{
  value: DeliverableKind;
  label: string;
  placeholder: string;
  defaultMode: "upload" | "url";
}> = [
  {
    value: "PHOTO",
    label: "Puja Photo",
    placeholder: "e.g., Sankalp & Aarti Completion Photo",
    defaultMode: "upload",
  },
  {
    value: "VIDEO",
    label: "Ritual Video",
    placeholder: "e.g., Complete Rudrabhishek Video Recording",
    defaultMode: "url",
  },
  {
    value: "PDF_REPORT",
    label: "PDF Report",
    placeholder: "e.g., Vastu Correction & Remedy Notes PDF",
    defaultMode: "upload",
  },
  {
    value: "LIVESTREAM_LINK",
    label: "Livestream Link",
    placeholder: "e.g., YouTube Live / Zoom Sacred Darshan Link",
    defaultMode: "url",
  },
];

const PRESIGN_ALLOWED_TYPES = new Set([
  "image/webp",
  "image/avif",
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

function KindIcon({ kind, className }: { kind: DeliverableKind; className?: string }) {
  switch (kind) {
    case "PHOTO":
      return <Camera className={className} />;
    case "VIDEO":
      return <Video className={className} />;
    case "PDF_REPORT":
      return <FileText className={className} />;
    case "LIVESTREAM_LINK":
      return <Radio className={className} />;
  }
}

function formatKindLabel(kind: DeliverableKind): string {
  return KIND_OPTIONS.find((item) => item.value === kind)?.label ?? kind;
}

export function DeliverableUploader({
  bookingId,
  bookingCode,
  currentStatus,
  existingDeliverables,
  canDirectUpload = true,
  onUploaded,
}: DeliverableUploaderProps) {
  const [kind, setKind] = React.useState<DeliverableKind>("PHOTO");
  const [sourceMode, setSourceMode] = React.useState<"upload" | "url">(
    canDirectUpload ? "upload" : "url"
  );
  const [title, setTitle] = React.useState("");
  const [externalUrl, setExternalUrl] = React.useState("");
  const [uploadedR2Key, setUploadedR2Key] = React.useState<string | null>(null);
  const [uploadedPublicUrl, setUploadedPublicUrl] = React.useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = React.useState<string | null>(null);

  const [visibleToDevotee, setVisibleToDevotee] = React.useState(true);
  const [markBookingCompleted, setMarkBookingCompleted] = React.useState(false);
  const [notifyDevotee, setNotifyDevotee] = React.useState(true);

  const [uploadingFile, setUploadingFile] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const selectedPlaceholder =
    KIND_OPTIONS.find((k) => k.value === kind)?.placeholder ??
    "e.g., Puja Completion Media or Report";

  function handleKindSelect(nextKind: DeliverableKind) {
    setKind(nextKind);
    setErrorMessage(null);
    setSuccessMessage(null);
    const meta = KIND_OPTIONS.find((k) => k.value === nextKind);
    if (meta) {
      if (!canDirectUpload || meta.defaultMode === "url") {
        setSourceMode("url");
      } else {
        setSourceMode("upload");
      }
    }
  }

  async function handleFileSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!PRESIGN_ALLOWED_TYPES.has(file.type)) {
      setErrorMessage(
        "Direct R2 upload supports JPG, PNG, WebP, AVIF, and PDF files. For MP4/video files, please paste an external YouTube, Vimeo, Drive, or Zoom link."
      );
      setSourceMode("url");
      return;
    }

    setUploadingFile(true);
    try {
      const folder = file.type === "application/pdf" ? "vastu" : "cms";
      const presignRes = await fetch("/api/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          folder,
        }),
      });

      const presignData = (await presignRes.json().catch(() => null)) as {
        uploadUrl?: string;
        key?: string;
        publicUrl?: string;
        error?: string;
      } | null;

      if (!presignRes.ok || !presignData?.uploadUrl || !presignData?.key) {
        throw new Error(
          presignData?.error ??
            "Direct R2 upload unavailable. You can switch to External URL mode below."
        );
      }

      const putRes = await fetch(presignData.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error(`Cloudflare R2 upload failed (${putRes.status}).`);
      }

      setUploadedR2Key(presignData.key);
      setUploadedPublicUrl(presignData.publicUrl ?? null);
      setUploadedFileName(file.name);
      if (!title.trim()) {
        const cleaned = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
        setTitle(cleaned.slice(0, 120));
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload file to Cloudflare R2."
      );
      setUploadedR2Key(null);
      setUploadedPublicUrl(null);
      setUploadedFileName(null);
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setErrorMessage("Please enter a short descriptive title for this deliverable.");
      return;
    }

    const r2KeyToSubmit = sourceMode === "upload" ? uploadedR2Key : null;
    const urlToSubmit = sourceMode === "url" ? externalUrl.trim() : "";

    if (!r2KeyToSubmit && !urlToSubmit) {
      setErrorMessage(
        sourceMode === "upload"
          ? "Please upload a file to Cloudflare R2 first, or switch to External URL."
          : "Please paste a valid YouTube, Zoom, Google Drive, or media URL."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/deliverables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title: trimmedTitle,
          r2Key: r2KeyToSubmit,
          externalUrl: urlToSubmit || null,
          visibleToDevotee,
          markBookingCompleted,
          notifyDevotee,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        deliverable?: RitualDeliverableDto;
        booking?: RitualOpsBookingDto;
        emailSent?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !payload?.deliverable || !payload?.booking) {
        throw new Error(payload?.error ?? "Failed to attach deliverable.");
      }

      setTitle("");
      setExternalUrl("");
      setUploadedR2Key(null);
      setUploadedPublicUrl(null);
      setUploadedFileName(null);
      setMarkBookingCompleted(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccessMessage(
        payload.emailSent
          ? `Attached "${payload.deliverable.title}" and emailed devotee.`
          : `Attached "${payload.deliverable.title}" to ${bookingCode}.`
      );

      onUploaded?.({
        deliverable: payload.deliverable,
        booking: payload.booking,
        emailSent: Boolean(payload.emailSent),
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save deliverable.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-sand-border bg-canvas/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-serif text-sm font-bold text-ink">
            Ritual Media &amp; Deliverables ({existingDeliverables.length})
          </h4>
          <p className="text-xs text-ink-muted">
            Attach completion photos, videos, PDF reports, or live darshan links for{" "}
            <span className="font-mono font-semibold text-ink">{bookingCode}</span>.
          </p>
        </div>
      </div>

      {/* Existing deliverables list */}
      {existingDeliverables.length > 0 ? (
        <div className="space-y-2">
          {existingDeliverables.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sand-border bg-surface px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-saffron-soft text-saffron">
                  <KindIcon kind={item.kind} className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                    <Badge variant="neutral" className="text-[11px]">
                      {formatKindLabel(item.kind)}
                    </Badge>
                    {item.visibleToDevotee ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-trust">
                        <Eye className="h-3 w-3" /> Devotee Visible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                        <EyeOff className="h-3 w-3" /> Internal Only
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {item.uploadedByName ? `Uploaded by ${item.uploadedByName} · ` : ""}
                    {new Date(item.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {item.r2Key ? ` · R2: ${item.r2Key}` : ""}
                  </p>
                </div>
              </div>

              {item.resolvedUrl ? (
                <a
                  href={item.resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-sand-border bg-canvas px-2.5 py-1 text-xs font-semibold text-saffron transition-colors hover:border-saffron hover:bg-saffron-soft"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-sand-border bg-surface/60 px-4 py-3 text-xs text-ink-muted">
          No deliverables attached yet. Upload completion photos, reports, or livestream links
          below.
        </div>
      )}

      {/* Upload / Attach Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3.5 rounded-lg border border-sand-border bg-surface p-4"
      >
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            1. Deliverable Type
          </Label>
          <div className="flex flex-wrap gap-2">
            {KIND_OPTIONS.map((option) => {
              const active = kind === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleKindSelect(option.value)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-saffron bg-saffron text-white shadow-xs"
                      : "border-sand-border bg-canvas text-ink hover:border-saffron/60 hover:text-saffron"
                  }`}
                >
                  <KindIcon kind={option.value} className="h-3.5 w-3.5" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`deliv-title-${bookingId}`}>Deliverable Title</Label>
            <Input
              id={`deliv-title-${bookingId}`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={selectedPlaceholder}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>Asset Source</Label>
            <div className="flex rounded-lg border border-sand-border bg-canvas p-1">
              <button
                type="button"
                onClick={() => setSourceMode("upload")}
                disabled={!canDirectUpload}
                title={
                  canDirectUpload
                    ? "Upload image or PDF directly to Cloudflare R2"
                    : "Direct R2 upload is available to admins & managers; use External URL"
                }
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  sourceMode === "upload"
                    ? "bg-surface text-saffron shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <UploadCloud className="h-3.5 w-3.5" /> Upload to R2
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("url")}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  sourceMode === "url"
                    ? "bg-surface text-saffron shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Link2 className="h-3.5 w-3.5" /> External URL
              </button>
            </div>
          </div>
        </div>

        {sourceMode === "upload" ? (
          <div className="space-y-2 rounded-lg border border-dashed border-sand-border bg-canvas/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={`deliv-file-${bookingId}`}
                className="text-xs font-medium text-ink-muted"
              >
                Select Photo (JPG/PNG/WebP/AVIF) or PDF Report for Cloudflare R2:
              </label>
              <input
                ref={fileInputRef}
                id={`deliv-file-${bookingId}`}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
                onChange={handleFileSelection}
                disabled={uploadingFile}
                className="block max-w-xs cursor-pointer text-xs text-ink file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-saffron-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-saffron hover:file:bg-saffron/15"
              />
            </div>

            {uploadingFile ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-saffron">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading securely to Cloudflare
                R2...
              </p>
            ) : uploadedR2Key ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-teal-trust/25 bg-teal-soft px-3 py-2 text-xs text-teal-trust">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Uploaded <strong>{uploadedFileName}</strong> ({uploadedR2Key})
                </span>
                {uploadedPublicUrl ? (
                  <a
                    href={uploadedPublicUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    Preview
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor={`deliv-url-${bookingId}`}>
              External Link URL (YouTube / Zoom / Drive / Video)
            </Label>
            <Input
              id={`deliv-url-${bookingId}`}
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://youtube.com/live/... or https://zoom.us/j/..."
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-ink">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={visibleToDevotee}
              onChange={(e) => setVisibleToDevotee(e.target.checked)}
              className="h-4 w-4 rounded border-sand-border accent-saffron"
            />
            <span>Visible to devotee in portal</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={markBookingCompleted}
              onChange={(e) => setMarkBookingCompleted(e.target.checked)}
              disabled={currentStatus === "COMPLETED"}
              className="h-4 w-4 rounded border-sand-border accent-saffron disabled:opacity-50"
            />
            <span className={currentStatus === "COMPLETED" ? "text-ink-muted" : ""}>
              {currentStatus === "COMPLETED"
                ? "Booking already COMPLETED"
                : "Mark booking COMPLETED"}
            </span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={notifyDevotee}
              onChange={(e) => setNotifyDevotee(e.target.checked)}
              className="h-4 w-4 rounded border-sand-border accent-saffron"
            />
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3.5 w-3.5 text-saffron" /> Email devotee notification
            </span>
          </label>
        </div>

        {errorMessage ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-lg border border-teal-trust/30 bg-teal-soft px-3 py-2 text-xs font-medium text-teal-trust">
            {successMessage}
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={submitting || uploadingFile}>
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Attaching...
              </>
            ) : (
              "Attach Deliverable"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
