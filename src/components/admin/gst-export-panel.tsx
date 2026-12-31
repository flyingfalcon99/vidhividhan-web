"use client";

import * as React from "react";
import {
  Building2,
  Calendar,
  Download,
  FileSpreadsheet,
  Globe2,
  IndianRupee,
  Loader2,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { cn, type SupportedCurrency } from "@/lib/utils";
import type { GstExportRow, GstExportTotals } from "@/modules/admin/gst-export.service";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
] as const;

interface GstPreviewResponse {
  year: number;
  month: number;
  filename: string;
  rowCount: number;
  totals: GstExportTotals;
  rows: GstExportRow[];
}

function formatMinorMoney(minorUnits: number, currency: SupportedCurrency): string {
  const major = minorUnits / 100;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
}

function getDefaultPeriod(): { year: number; month: number } {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
}

export interface GstExportPanelProps {
  defaultYear?: number;
  defaultMonth?: number;
}

export function GstExportPanel({ defaultYear, defaultMonth }: GstExportPanelProps) {
  const fallback = React.useMemo(() => getDefaultPeriod(), []);
  const [year, setYear] = React.useState<number>(defaultYear ?? fallback.year);
  const [month, setMonth] = React.useState<number>(defaultMonth ?? fallback.month);
  const [preview, setPreview] = React.useState<GstPreviewResponse | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [downloading, setDownloading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const yearOptions = React.useMemo(() => {
    const baseYear = Math.max(fallback.year, defaultYear ?? fallback.year);
    const list: number[] = [];
    for (let y = baseYear + 1; y >= 2024; y -= 1) {
      list.push(y);
    }
    return list;
  }, [fallback.year, defaultYear]);

  const loadPreview = React.useCallback(async (targetYear: number, targetMonth: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/reports/gst-csv?year=${targetYear}&month=${targetMonth}&format=json`,
        { cache: "no-store" }
      );
      const data = (await res.json().catch(() => null)) as
        (GstPreviewResponse & { error?: string }) | null;

      if (!res.ok || !data?.totals) {
        throw new Error(data?.error ?? "Unable to load monthly GST summary.");
      }

      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load GSTR-1 preview.");
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadPreview(year, month);
  }, [year, month, loadPreview]);

  async function handleDownloadCsv() {
    setDownloading(true);
    setError(null);
    try {
      const url = `/api/admin/reports/gst-csv?year=${year}&month=${month}`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const errPayload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errPayload?.error ?? "Failed to download GSTR-1 CSV.");
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const filename =
        preview?.filename ?? `vidhividhan-gstr1-${year}-${String(month).padStart(2, "0")}.csv`;

      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download CSV.");
    } finally {
      setDownloading(false);
    }
  }

  const totals = preview?.totals;
  const selectedMonthLabel = MONTHS.find((m) => m.value === month)?.label ?? String(month);

  return (
    <div className="space-y-6">
      {/* Period Selector & Primary Download Action */}
      <Card>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="saffron">GSTR-1 CA Ledger</Badge>
              <Badge variant="trust">RFC 4180 · Exact Paisa Balance</Badge>
            </div>
            <CardTitle className="mt-2 text-2xl">Monthly GST &amp; Export CSV</CardTitle>
            <CardDescription>
              Generate statutory Indian GST (CGST/SGST/IGST) and Zero-Rated USD Export (LUT) reports
              for your Chartered Accountant.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="gst-month" className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-saffron" />
                Month
              </Label>
              <select
                id="gst-month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="flex h-10 min-w-[140px] rounded-lg border border-sand-border bg-surface px-3 text-sm font-medium text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gst-year">Year</Label>
              <select
                id="gst-year"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="flex h-10 min-w-[100px] rounded-lg border border-sand-border bg-surface px-3 text-sm font-medium text-ink focus-visible:border-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={loading}
              onClick={() => void loadPreview(year, month)}
              aria-label="Refresh GST preview"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={downloading || loading}
              onClick={() => void handleDownloadCsv()}
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preparing CSV…
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Download GSTR-1 CSV
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
            <span>Invoice Count</span>
            <Receipt className="h-4 w-4 text-saffron" />
          </div>
          <p className="mt-2 font-serif text-2xl font-bold text-ink">
            {loading ? "—" : (totals?.invoiceCount ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            {totals
              ? `${totals.inrInvoiceCount} INR · ${totals.usdInvoiceCount} USD · ${totals.b2bInvoiceCount} B2B`
              : `${selectedMonthLabel} ${year}`}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
            <span>Total Taxable (INR)</span>
            <IndianRupee className="h-4 w-4 text-saffron" />
          </div>
          <p className="mt-2 font-serif text-xl font-bold text-ink">
            {loading ? "—" : formatMinorMoney(totals?.taxableValueInrMinor ?? 0, "INR")}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">Subtotal less discounts</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
            <span>CGST (Intra-State)</span>
            <FileSpreadsheet className="h-4 w-4 text-teal-trust" />
          </div>
          <p className="mt-2 font-serif text-xl font-bold text-ink">
            {loading ? "—" : formatMinorMoney(totals?.cgstInrMinor ?? 0, "INR")}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">Central GST share</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
            <span>SGST (Intra-State)</span>
            <FileSpreadsheet className="h-4 w-4 text-teal-trust" />
          </div>
          <p className="mt-2 font-serif text-xl font-bold text-ink">
            {loading ? "—" : formatMinorMoney(totals?.sgstInrMinor ?? 0, "INR")}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">State GST share</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
            <span>IGST (Inter-State)</span>
            <Building2 className="h-4 w-4 text-saffron" />
          </div>
          <p className="mt-2 font-serif text-xl font-bold text-ink">
            {loading ? "—" : formatMinorMoney(totals?.igstInrMinor ?? 0, "INR")}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Total GST: {formatMinorMoney(totals?.totalTaxInrMinor ?? 0, "INR")}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
            <span>Gross INR / USD</span>
            <Globe2 className="h-4 w-4 text-teal-trust" />
          </div>
          <p className="mt-2 font-serif text-lg font-bold text-ink">
            {loading ? "—" : formatMinorMoney(totals?.totalInrMinor ?? 0, "INR")}
          </p>
          <p className="mt-1 text-xs font-semibold text-teal-trust">
            USD Exports: {loading ? "—" : formatMinorMoney(totals?.totalUsdMinor ?? 0, "USD")}
          </p>
        </Card>
      </div>

      {/* Live Preview Table */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-border bg-sand/50 px-5 py-3.5">
          <div>
            <h4 className="font-serif text-base font-bold text-ink">
              Issued Invoices Preview — {selectedMonthLabel} {year}
            </h4>
            <p className="text-xs text-ink-muted">
              Every CSV download is logged in the immutable Admin Audit Trail (
              <code>GST_EXPORT_GENERATED</code>).
            </p>
          </div>
          {preview ? (
            <Badge variant="neutral" className="font-mono text-[11px]">
              {preview.filename}
            </Badge>
          ) : null}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-saffron" />
            Calculating GSTR-1 summary…
          </div>
        ) : !preview || preview.rows.length === 0 ? (
          <div className="py-12 text-center">
            <FileSpreadsheet className="mx-auto h-8 w-8 text-ink-muted/50" />
            <p className="mt-2 font-serif text-base font-bold text-ink">
              No invoices issued in {selectedMonthLabel} {year}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              You can still download a header-only nil GSTR-1 CSV for CA filing records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-sand-border bg-canvas text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Date (IST)</th>
                  <th className="px-4 py-3">Buyer &amp; GSTIN</th>
                  <th className="px-4 py-3">Tax Mode</th>
                  <th className="px-4 py-3 text-right">Taxable</th>
                  <th className="px-4 py-3 text-right">CGST</th>
                  <th className="px-4 py-3 text-right">SGST</th>
                  <th className="px-4 py-3 text-right">IGST</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border bg-surface">
                {preview.rows.slice(0, 25).map((row) => (
                  <tr key={row.invoiceNumber} className="hover:bg-canvas/70">
                    <td className="px-4 py-3 font-mono font-semibold text-ink">
                      {row.invoiceNumber}
                      <div className="text-[10px] font-normal text-ink-muted">
                        {row.orderNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{row.invoiceDate}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">
                        {row.buyerLegalName || row.buyerName}
                      </p>
                      {row.buyerGstin ? (
                        <span className="font-mono text-[11px] text-teal-trust">
                          GSTIN: {row.buyerGstin}
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-muted">
                          B2C {row.buyerState ? `· ${row.buyerState}` : ""}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={row.taxMode === "ZERO_RATED_EXPORT" ? "trust" : "saffron"}
                        className="text-[10px]"
                      >
                        {row.taxMode.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-ink">
                      {formatMinorMoney(row.taxableValueMinor, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-ink-muted">
                      {formatMinorMoney(row.cgstMinor, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-ink-muted">
                      {formatMinorMoney(row.sgstMinor, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-ink-muted">
                      {formatMinorMoney(row.igstMinor, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-ink">
                      {formatMinorMoney(row.totalMinor, row.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preview.rows.length > 25 ? (
              <div className="border-t border-sand-border bg-canvas px-4 py-2.5 text-center text-xs text-ink-muted">
                Showing first 25 of {preview.rows.length} invoices. Download the CSV for the full
                monthly ledger.
              </div>
            ) : null}
          </div>
        )}
      </Card>
    </div>
  );
}
