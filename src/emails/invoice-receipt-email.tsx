import * as React from "react";
import { Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";
import type { InvoiceDto } from "@/modules/invoicing/invoicing.types";
import { formatPdfMoney } from "@/modules/invoicing/gst-calculator";

export interface InvoiceReceiptEmailProps {
  invoice: InvoiceDto;
}

function formatEmailDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export function InvoiceReceiptEmail({ invoice }: InvoiceReceiptEmailProps) {
  const isExport =
    invoice.invoiceType === "EXPORT_RECEIPT_USD" || invoice.taxMode === "ZERO_RATED_EXPORT";
  const formattedTotal = formatPdfMoney(invoice.totalMinor, invoice.currency);
  const docLabel = isExport ? "Export Receipt (Zero-Rated LUT)" : "GST Tax Invoice";

  return (
    <BaseEmailLayout
      preview={`${docLabel} ${invoice.invoiceNumber} for Order ${invoice.orderNumber} (${formattedTotal})`}
    >
      <Text
        style={{
          fontSize: "20px",
          fontWeight: 700,
          color: "#4a1c12",
          margin: "0 0 12px",
        }}
      >
        Your {docLabel} is Ready
      </Text>

      <Text
        style={{
          fontSize: "14px",
          lineHeight: "22px",
          color: "#3d261d",
          margin: "0 0 18px",
        }}
      >
        Namaste {invoice.buyerName}, thank you for placing your faith in Vidhividhan. Please find
        your official {docLabel} PDF attached to this email for your records.
      </Text>

      <Section
        style={{
          backgroundColor: "#fdf8f0",
          border: "1px solid #e8d8c3",
          borderRadius: "10px",
          padding: "16px 20px",
          marginBottom: "20px",
        }}
      >
        <Text style={rowStyle}>
          <strong>Invoice Number:</strong> {invoice.invoiceNumber}
        </Text>
        <Text style={rowStyle}>
          <strong>Order Number:</strong> {invoice.orderNumber}
        </Text>
        <Text style={rowStyle}>
          <strong>Issue Date:</strong> {formatEmailDate(invoice.issuedAt)}
        </Text>
        {invoice.buyerLegalName ? (
          <Text style={rowStyle}>
            <strong>Billed Legal Entity:</strong> {invoice.buyerLegalName}
          </Text>
        ) : null}
        {invoice.buyerGstin ? (
          <Text style={rowStyle}>
            <strong>Buyer GSTIN:</strong> {invoice.buyerGstin}
          </Text>
        ) : null}
        <Text
          style={{
            ...rowStyle,
            marginBottom: "0",
            paddingTop: "8px",
            borderTop: "1px solid #e8d8c3",
            fontSize: "15px",
            color: "#4a1c12",
          }}
        >
          <strong>Total Paid:</strong> {formattedTotal}
        </Text>
      </Section>

      <Text
        style={{
          fontSize: "13px",
          lineHeight: "20px",
          color: "#6f4a3d",
          margin: "0",
        }}
      >
        {isExport
          ? "The attached Export Receipt PDF confirms your zero-rated international supply under LUT. You can also download a fresh copy anytime from your Vidhividhan Account."
          : "The attached GST Tax Invoice PDF includes full HSN/SAC and CGST/SGST/IGST details for accounting and Input Tax Credit (ITC) claims. You can also download a fresh copy anytime from your Vidhividhan Account."}
      </Text>
    </BaseEmailLayout>
  );
}

const rowStyle: React.CSSProperties = {
  fontSize: "13.5px",
  lineHeight: "22px",
  color: "#3d261d",
  margin: "0 0 6px",
};
