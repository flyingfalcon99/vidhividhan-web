"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileClock,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import {
  CONSENT_TYPES,
  CURRENT_PRIVACY_POLICY_VERSION,
  type ConsentType,
  type SupportTicketDto,
  type UserConsentDto,
} from "@/modules/account/account.types";

export interface PrivacyConsentsData {
  policyVersion: string;
  latestByType: Record<ConsentType, UserConsentDto | null>;
  history: UserConsentDto[];
  lastExportRequestedAt: string | null;
  lastDeletionRequestedAt: string | null;
}

export interface PrivacyConsentPanelProps {
  initialConsents?: PrivacyConsentsData;
}

const CONSENT_COPY: Record<ConsentType, { title: string; description: string }> = {
  SPIRITUAL_PROFILE: {
    title: "Spiritual Identity & Sankalp Preferences",
    description:
      "Store your Gotra, Kuldevta, Ishta Devta, tradition, and Sankalp notes to auto-fill ritual bookings.",
  },
  ASTROLOGICAL_PROFILE: {
    title: "Birth Chart & Astrological Parameters",
    description:
      "Store your date, time, and place of birth along with preferred chart style for Kundali & consultations.",
  },
  FAMILY_PROFILES: {
    title: "Family Member Profiles for Sankalp",
    description:
      "Maintain saved family members (names, relations, Gotra, Nakshatra) for 1-click family Sankalp inclusion.",
  },
  REMINDER_COMMUNICATIONS: {
    title: "Life-Event & Lunar Tithi Reminders",
    description:
      "Allow Vidhividhan to notify you before personal birthdays, anniversaries, Shraddha Tithis, and festivals.",
  },
  PRIVACY_TERMS: {
    title: "Vidhividhan Data Privacy & Retention Terms",
    description:
      "Acknowledgement of Vidhividhan's DPDP-aligned personal data handling and statutory GST ledger retention.",
  },
};

function formatAuditTime(iso: string | null | undefined): string {
  if (!iso) return "Not yet recorded";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function PrivacyConsentPanel({ initialConsents }: PrivacyConsentPanelProps) {
  const [data, setData] = React.useState<PrivacyConsentsData | null>(initialConsents ?? null);
  const [loading, setLoading] = React.useState(initialConsents === undefined);
  const [busyConsent, setBusyConsent] = React.useState<ConsentType | null>(null);
  const [exporting, setExporting] = React.useState(false);

  const [showDeleteModal, setShowDeleteModal] = React.useState(false);
  const [deleteReason, setDeleteReason] = React.useState("");
  const [deleteConfirmed, setDeleteConfirmed] = React.useState(false);
  const [submittingDelete, setSubmittingDelete] = React.useState(false);
  const [deletionTicket, setDeletionTicket] = React.useState<SupportTicketDto | null>(null);

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      if (initialConsents !== undefined) return;
      setLoading(true);
      try {
        const res = await fetch("/api/account/privacy");
        if (res.ok) {
          const json = (await res.json()) as PrivacyConsentsData;
          if (!cancelled) setData(json);
        }
      } catch {
        if (!cancelled) {
          setFeedback({ type: "error", message: "Unable to load privacy consent records." });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialConsents]);

  async function handleToggleConsent(consentType: ConsentType, nextGranted: boolean) {
    setBusyConsent(consentType);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentType, granted: nextGranted }),
      });
      const json = (await res.json().catch(() => ({}))) as Partial<PrivacyConsentsData> & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Unable to update consent.");
      }
      if (json.latestByType && json.history) {
        setData({
          policyVersion: json.policyVersion ?? CURRENT_PRIVACY_POLICY_VERSION,
          latestByType: json.latestByType,
          history: json.history,
          lastExportRequestedAt: json.lastExportRequestedAt ?? null,
          lastDeletionRequestedAt: json.lastDeletionRequestedAt ?? null,
        });
      }
      setFeedback({
        type: "success",
        message: `${CONSENT_COPY[consentType].title} consent ${nextGranted ? "granted" : "revoked"} and logged.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to update consent.",
      });
    } finally {
      setBusyConsent(null);
    }
  }

  async function handleDownloadExport() {
    setExporting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/privacy/export", { method: "POST" });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || "Unable to export personal data.");
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vidhividhan-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      const refreshed = await fetch("/api/account/privacy");
      if (refreshed.ok) {
        setData((await refreshed.json()) as PrivacyConsentsData);
      }

      setFeedback({
        type: "success",
        message: "Your personal data archive (JSON) has been downloaded and logged for audit.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to download personal data.",
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleSubmitDeletion(e: React.FormEvent) {
    e.preventDefault();
    if (!deleteConfirmed) {
      setFeedback({
        type: "error",
        message: "Please confirm you understand how statutory records and profile purging work.",
      });
      return;
    }

    setSubmittingDelete(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/privacy/delete-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: deleteReason }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        ticket?: SupportTicketDto;
        deletionRequestedAt?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "Unable to submit deletion request.");
      }

      setDeletionTicket(json.ticket ?? null);
      setShowDeleteModal(false);
      setDeleteReason("");
      setDeleteConfirmed(false);

      const refreshed = await fetch("/api/account/privacy");
      if (refreshed.ok) {
        setData((await refreshed.json()) as PrivacyConsentsData);
      }

      setFeedback({
        type: "success",
        message: json.ticket
          ? `Deletion request submitted under high-priority ticket ${json.ticket.ticketCode}.`
          : "Your account/profile deletion request has been logged.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Unable to submit deletion request.",
      });
    } finally {
      setSubmittingDelete(false);
    }
  }

  const policyVersion = data?.policyVersion ?? CURRENT_PRIVACY_POLICY_VERSION;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border-saffron/25 bg-saffron-soft/45">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-saffron" />
              <CardTitle>Privacy &amp; Explicit Consent Controls</CardTitle>
              <Badge variant="saffron">Policy {policyVersion}</Badge>
            </div>
            <CardDescription className="max-w-2xl">
              Your spiritual identity, family Gotra/Nakshatra records, and birth chart data are
              private and consent-gated. Every grant or revocation is recorded as an immutable
              compliance audit event.
            </CardDescription>
          </div>
          <Badge variant="trust">DPDP Compliance Gate</Badge>
        </div>
      </Card>

      {feedback ? (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-teal-trust/25 bg-teal-soft text-teal-trust"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {deletionTicket ? (
        <Card className="border-amber-300 bg-amber-50/70">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-ink">
                Account / Profile Deletion Request Logged ({deletionTicket.ticketCode})
              </p>
              <p className="text-ink-muted">
                Our Privacy &amp; Seva Compliance team has received your high-priority ticket. You
                can track progress under Help &amp; Support.
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Consent Toggles */}
      <Card>
        <div className="mb-4">
          <CardTitle>Granular Data Consents</CardTitle>
          <CardDescription>
            Toggle any category at any time. Revoking consent immediately creates a timestamped
            revocation entry.
          </CardDescription>
        </div>

        {loading ? (
          <p className="text-sm text-ink-muted">Loading consent status…</p>
        ) : (
          <div className="divide-y divide-sand-border">
            {CONSENT_TYPES.map((type) => {
              const latest = data?.latestByType[type] ?? null;
              const isGranted = Boolean(latest?.granted);
              const meta = CONSENT_COPY[type];
              const isBusy = busyConsent === type;

              return (
                <div
                  key={type}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{meta.title}</span>
                      <Badge variant={isGranted ? "trust" : "neutral"}>
                        {isGranted ? "Granted" : latest ? "Revoked" : "Not Granted"}
                      </Badge>
                    </div>
                    <p className="text-sm text-ink-muted">{meta.description}</p>
                    <p className="text-xs text-ink-muted/80">
                      {latest
                        ? isGranted
                          ? `Granted on ${formatAuditTime(latest.grantedAt)} · Policy ${latest.policyVersion}`
                          : `Revoked on ${formatAuditTime(latest.revokedAt ?? latest.grantedAt)} · Policy ${latest.policyVersion}`
                        : "No consent decision recorded yet."}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={isGranted ? "outline" : "primary"}
                      disabled={isBusy}
                      onClick={() => handleToggleConsent(type, !isGranted)}
                    >
                      {isBusy ? "Recording…" : isGranted ? "Revoke Consent" : "Grant Consent"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Data Portability & Deletion Rights */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Download className="h-5 w-5 text-saffron" />
              <CardTitle>Download My Data (JSON)</CardTitle>
            </div>
            <CardDescription>
              Export a complete machine-readable JSON copy of your spiritual identity, birth chart
              parameters, family profiles, reminders, addresses, GST billing profiles, consents, and
              support tickets (excluding credentials and tokens).
            </CardDescription>
            {data?.lastExportRequestedAt ? (
              <p className="text-xs text-teal-trust">
                Last exported: {formatAuditTime(data.lastExportRequestedAt)}
              </p>
            ) : null}
          </div>
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadExport}
              disabled={exporting}
            >
              <Download className="h-4 w-4" />
              {exporting ? "Preparing JSON Archive…" : "Download My Data (JSON)"}
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4 border-red-200/80">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-700" />
              <CardTitle>Request Account / Profile Deletion</CardTitle>
            </div>
            <CardDescription>
              Request erasure of your spiritual, astrological, family, and saved address data.
              Statutory Indian GST invoices are preserved strictly as mandated by tax law.
            </CardDescription>
            {data?.lastDeletionRequestedAt ? (
              <p className="text-xs text-amber-800">
                Latest deletion request logged: {formatAuditTime(data.lastDeletionRequestedAt)}
              </p>
            ) : null}
          </div>
          <div>
            <Button
              type="button"
              variant="outline"
              className="border-red-300 text-red-800 hover:border-red-500 hover:bg-red-50 hover:text-red-900"
              onClick={() => setShowDeleteModal(true)}
            >
              <Trash2 className="h-4 w-4" />
              Request Account / Profile Deletion
            </Button>
          </div>
        </Card>
      </div>

      {/* Audit History */}
      {data && data.history.length > 0 ? (
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <FileClock className="h-4 w-4 text-saffron" />
            <CardTitle className="text-base">Recent Consent &amp; Compliance Audit Log</CardTitle>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sand-border text-ink-muted">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Category / Event</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 pr-4 font-semibold">Policy</th>
                  <th className="py-2 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/60">
                {data.history.slice(0, 10).map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2 pr-4 font-medium text-ink">
                      {entry.exportRequestedAt
                        ? "Personal Data Export"
                        : entry.deletionRequestedAt
                          ? "Deletion Request"
                          : CONSENT_COPY[entry.consentType].title}
                    </td>
                    <td className="py-2 pr-4">
                      {entry.exportRequestedAt ? (
                        <Badge variant="saffron">Exported</Badge>
                      ) : entry.deletionRequestedAt ? (
                        <Badge variant="dark">Deletion Requested</Badge>
                      ) : entry.granted ? (
                        <Badge variant="trust">
                          <CheckCircle2 className="h-3 w-3" /> Granted
                        </Badge>
                      ) : (
                        <Badge variant="neutral">Revoked</Badge>
                      )}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">{entry.policyVersion}</td>
                    <td className="py-2 text-ink-muted">
                      {formatAuditTime(
                        entry.exportRequestedAt ??
                          entry.deletionRequestedAt ??
                          entry.revokedAt ??
                          entry.grantedAt
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* Deletion Confirmation Modal */}
      {showDeleteModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-request-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
        >
          <Card className="w-full max-w-lg border-red-200 bg-surface shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="delete-request-modal-title"
                  className="font-serif text-lg font-bold text-ink"
                >
                  Confirm Account / Profile Deletion Request
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  This logs a high-priority compliance ticket and revokes active privacy consent.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleSubmitDeletion} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="delete-reason">
                  Reason or scope of deletion (e.g., Full account or Spiritual/Birth data only) *
                </Label>
                <textarea
                  id="delete-reason"
                  required
                  minLength={5}
                  maxLength={1500}
                  rows={4}
                  placeholder="Please describe whether you wish to purge your entire account or only your saved spiritual/astrological profiles…"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-ink-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteConfirmed}
                  onChange={(e) => setDeleteConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-saffron"
                />
                <span>
                  I understand this action initiates a verified data erasure workflow and that
                  statutory GST tax invoices for completed orders must be retained per Indian tax
                  regulations.
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowDeleteModal(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingDelete || !deleteConfirmed}
                  className="bg-red-700 text-white hover:bg-red-800"
                >
                  {submittingDelete ? "Submitting Request…" : "Submit Deletion Request"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
