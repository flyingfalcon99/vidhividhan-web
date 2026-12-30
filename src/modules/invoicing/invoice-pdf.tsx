import * as React from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
  type DocumentProps,
} from "@react-pdf/renderer";
import type { InvoiceDto } from "./invoicing.types";
import { amountInWords, formatPdfMoney, resolveStateDisplay } from "./gst-calculator";

const COLORS = {
  maroon: "#4A1C12",
  gold: "#F5C27B",
  saffron: "#C25114",
  cream: "#FDF8F0",
  border: "#E8D8C3",
  ink: "#231511",
  muted: "#6F4A3D",
  white: "#FFFFFF",
} as const;

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: COLORS.ink,
    backgroundColor: COLORS.white,
    paddingTop: 28,
    paddingBottom: 34,
    paddingHorizontal: 32,
  },
  headerBand: {
    backgroundColor: COLORS.maroon,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  brandTitle: {
    fontFamily: "Times-Bold",
    fontSize: 20,
    color: COLORS.white,
    letterSpacing: 1.8,
  },
  brandTagline: {
    fontSize: 8.5,
    color: COLORS.gold,
    marginTop: 3,
  },
  docBadgeWrap: {
    alignItems: "flex-end",
    maxWidth: 250,
  },
  docTypeTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11.5,
    color: COLORS.white,
    textAlign: "right",
  },
  docTypeSub: {
    fontSize: 8,
    color: COLORS.gold,
    marginTop: 3,
    textAlign: "right",
  },
  saffronRule: {
    height: 3,
    backgroundColor: COLORS.saffron,
    marginBottom: 12,
  },
  metaStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  metaCell: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 7.5,
    color: COLORS.muted,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  metaValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: COLORS.ink,
  },
  partiesRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  partyBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    padding: 10,
  },
  partyHeading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    color: COLORS.saffron,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  partyName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: COLORS.maroon,
    marginBottom: 3,
  },
  partyLine: {
    fontSize: 8.5,
    color: COLORS.ink,
    lineHeight: 1.35,
    marginBottom: 1.5,
  },
  partyMuted: {
    fontSize: 8,
    color: COLORS.muted,
    lineHeight: 1.35,
    marginBottom: 1.5,
  },
  table: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 14,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: COLORS.maroon,
    paddingVertical: 7,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  th: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: COLORS.white,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 6.5,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: "flex-start",
  },
  tableRowAlt: {
    backgroundColor: COLORS.cream,
  },
  td: {
    fontSize: 8.2,
    color: COLORS.ink,
  },
  tdBold: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8.2,
    color: COLORS.ink,
  },
  tdSub: {
    fontSize: 7.2,
    color: COLORS.muted,
    marginTop: 1.5,
  },
  colIdx: { width: "4%", textAlign: "center" },
  colDesc: { width: "31%", paddingRight: 4 },
  colHsn: { width: "10%", textAlign: "center" },
  colQty: { width: "6%", textAlign: "right" },
  colRate: { width: "12%", textAlign: "right" },
  colTaxable: { width: "12%", textAlign: "right" },
  colGst: { width: "7%", textAlign: "right" },
  colTax: { width: "9%", textAlign: "right" },
  colTotal: { width: "9%", textAlign: "right" },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  wordsColumn: {
    flex: 1.2,
    justifyContent: "space-between",
  },
  wordsBox: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    padding: 9,
    marginBottom: 8,
  },
  wordsLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: COLORS.muted,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  wordsText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8.8,
    color: COLORS.maroon,
    lineHeight: 1.35,
  },
  declarationBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    padding: 8,
  },
  declarationTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: COLORS.saffron,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  declarationText: {
    fontSize: 7.6,
    color: COLORS.muted,
    lineHeight: 1.38,
  },
  totalsColumn: {
    flex: 0.95,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    padding: 10,
  },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2.5,
  },
  totalLabel: {
    fontSize: 8.5,
    color: COLORS.muted,
  },
  totalValue: {
    fontSize: 8.5,
    color: COLORS.ink,
    fontFamily: "Helvetica-Bold",
  },
  grandTotalDivider: {
    height: 1.5,
    backgroundColor: COLORS.saffron,
    marginVertical: 6,
  },
  grandTotalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 2,
  },
  grandTotalLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: COLORS.maroon,
  },
  grandTotalValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    color: COLORS.maroon,
  },
  footer: {
    marginTop: "auto",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  footerNote: {
    fontSize: 7.5,
    color: COLORS.muted,
    maxWidth: 310,
    lineHeight: 1.35,
  },
  signatoryBlock: {
    alignItems: "flex-end",
  },
  signatoryOrg: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    color: COLORS.maroon,
    marginBottom: 14,
  },
  signatoryLine: {
    fontSize: 8,
    color: COLORS.ink,
    fontFamily: "Helvetica-Bold",
  },
  signatoryMotto: {
    fontSize: 7.5,
    color: COLORS.saffron,
    marginTop: 2,
  },
});

function formatIssuedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function formatGstRate(gstRateBps: number): string {
  const pct = gstRateBps / 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(2)}%`;
}

function formatTaxModeLabel(invoice: InvoiceDto): string {
  switch (invoice.taxMode) {
    case "INTRA_STATE_GST":
      return "Intra-State GST (CGST + SGST)";
    case "INTER_STATE_GST":
      return "Inter-State GST (IGST)";
    case "ZERO_RATED_EXPORT":
      return "Zero-Rated Export (LUT)";
  }
}

export interface InvoicePdfDocumentProps {
  invoice: InvoiceDto;
}

export function InvoicePdfDocument({ invoice }: InvoicePdfDocumentProps) {
  const isExport =
    invoice.invoiceType === "EXPORT_RECEIPT_USD" || invoice.taxMode === "ZERO_RATED_EXPORT";
  const taxableSubtotalMinor = Math.max(0, invoice.subtotalMinor - invoice.discountMinor);
  const words = amountInWords(invoice.totalMinor, invoice.currency);

  const buyerAddr = invoice.buyerRegisteredAddressSnapshot;
  const buyerAddrLine = buyerAddr
    ? [buyerAddr.line1, buyerAddr.line2, `${buyerAddr.city} - ${buyerAddr.postalCode}`]
        .filter(Boolean)
        .join(", ")
    : null;

  return (
    <Document
      title={`Vidhividhan Invoice ${invoice.invoiceNumber}`}
      author={invoice.sellerLegalName}
      subject={
        isExport
          ? `Export Receipt ${invoice.invoiceNumber}`
          : `GST Tax Invoice ${invoice.invoiceNumber}`
      }
      creator="Vidhividhan Invoicing Engine"
    >
      <Page size="A4" style={styles.page}>
        {/* Maroon Brand Header */}
        <View style={styles.headerBand}>
          <View>
            <Text style={styles.brandTitle}>VIDHIVIDHAN</Text>
            <Text style={styles.brandTagline}>Your Faith. Our Responsibility.</Text>
          </View>
          <View style={styles.docBadgeWrap}>
            <Text style={styles.docTypeTitle}>
              {isExport ? "EXPORT INVOICE / RECEIPT" : "TAX INVOICE"}
            </Text>
            <Text style={styles.docTypeSub}>
              {isExport ? "(LUT ZERO-RATED EXPORT SUPPLY)" : "(ORIGINAL FOR RECIPIENT)"}
            </Text>
          </View>
        </View>
        <View style={styles.saffronRule} />

        {/* Statutory Metadata Strip */}
        <View style={styles.metaStrip}>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Invoice No.</Text>
            <Text style={styles.metaValue}>{invoice.invoiceNumber}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Invoice Date</Text>
            <Text style={styles.metaValue}>{formatIssuedDate(invoice.issuedAt)}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Order Number</Text>
            <Text style={styles.metaValue}>{invoice.orderNumber}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Supply Type</Text>
            <Text style={styles.metaValue}>{formatTaxModeLabel(invoice)}</Text>
          </View>
        </View>

        {/* Seller & Buyer Cards */}
        <View style={styles.partiesRow}>
          <View style={styles.partyBox}>
            <Text style={styles.partyHeading}>Sold By (Supplier)</Text>
            <Text style={styles.partyName}>{invoice.sellerLegalName}</Text>
            <Text style={styles.partyLine}>{invoice.sellerAddress}</Text>
            <Text style={styles.partyLine}>GSTIN: {invoice.sellerGstin}</Text>
            <Text style={styles.partyMuted}>
              State: {resolveStateDisplay(invoice.sellerStateCode)}
            </Text>
          </View>

          <View style={styles.partyBox}>
            <Text style={styles.partyHeading}>
              {invoice.buyerGstin ? "Billed To (B2B GST Recipient)" : "Billed To (Customer)"}
            </Text>
            <Text style={styles.partyName}>{invoice.buyerLegalName || invoice.buyerName}</Text>
            {invoice.buyerLegalName && invoice.buyerLegalName !== invoice.buyerName ? (
              <Text style={styles.partyLine}>Attn: {invoice.buyerName}</Text>
            ) : null}
            <Text style={styles.partyLine}>Email: {invoice.buyerEmail}</Text>
            {invoice.buyerGstin ? (
              <Text style={styles.partyLine}>Buyer GSTIN: {invoice.buyerGstin}</Text>
            ) : null}
            {buyerAddrLine ? <Text style={styles.partyLine}>{buyerAddrLine}</Text> : null}
            <Text style={styles.partyMuted}>
              Place of Supply:{" "}
              {isExport ? "Outside India (Export)" : resolveStateDisplay(invoice.buyerStateCode)}
            </Text>
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colIdx]}>#</Text>
            <Text style={[styles.th, styles.colDesc]}>Description</Text>
            <Text style={[styles.th, styles.colHsn]}>HSN/SAC</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colRate]}>Rate</Text>
            <Text style={[styles.th, styles.colTaxable]}>Taxable</Text>
            <Text style={[styles.th, styles.colGst]}>GST %</Text>
            <Text style={[styles.th, styles.colTax]}>Tax</Text>
            <Text style={[styles.th, styles.colTotal]}>Total</Text>
          </View>

          {invoice.lineItemsSnapshot.map((line, index) => {
            const lineTax = line.cgstMinor + line.sgstMinor + line.igstMinor;
            return (
              <View
                key={`${line.sku}-${index}`}
                style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}
              >
                <Text style={[styles.td, styles.colIdx]}>{index + 1}</Text>
                <View style={styles.colDesc}>
                  <Text style={styles.tdBold}>{line.title}</Text>
                  <Text style={styles.tdSub}>
                    {line.variantName} | SKU: {line.sku}
                  </Text>
                </View>
                <Text style={[styles.td, styles.colHsn]}>{line.hsnSacCode || "-"}</Text>
                <Text style={[styles.td, styles.colQty]}>{line.quantity}</Text>
                <Text style={[styles.td, styles.colRate]}>
                  {formatPdfMoney(line.unitPriceMinor, invoice.currency)}
                </Text>
                <Text style={[styles.td, styles.colTaxable]}>
                  {formatPdfMoney(line.taxableValueMinor, invoice.currency)}
                </Text>
                <Text style={[styles.td, styles.colGst]}>{formatGstRate(line.gstRateBps)}</Text>
                <Text style={[styles.td, styles.colTax]}>
                  {formatPdfMoney(lineTax, invoice.currency)}
                </Text>
                <Text style={[styles.tdBold, styles.colTotal]}>
                  {formatPdfMoney(line.lineTotalMinor, invoice.currency)}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Summary & Statutory Declarations */}
        <View style={styles.summaryRow}>
          <View style={styles.wordsColumn}>
            <View style={styles.wordsBox}>
              <Text style={styles.wordsLabel}>Total Amount in Words</Text>
              <Text style={styles.wordsText}>{words}</Text>
            </View>

            <View style={styles.declarationBox}>
              <Text style={styles.declarationTitle}>
                {isExport ? "Export LUT Declaration" : "Tax & Statutory Declaration"}
              </Text>
              <Text style={styles.declarationText}>
                {isExport
                  ? "SUPPLY MEANT FOR EXPORT OF GOODS / SERVICES UNDER LETTER OF UNDERTAKING (LUT) WITHOUT PAYMENT OF INTEGRATED TAX (IGST). Zero-rated supply under Section 16 of the IGST Act, 2017."
                  : "Certified that the particulars given above are true and correct. Tax is not payable under Reverse Charge Mechanism (RCM). Subject to Gurugram, Haryana jurisdiction."}
              </Text>
            </View>
          </View>

          <View style={styles.totalsColumn}>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Gross Subtotal</Text>
              <Text style={styles.totalValue}>
                {formatPdfMoney(invoice.subtotalMinor, invoice.currency)}
              </Text>
            </View>

            {invoice.discountMinor > 0 ? (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Discount</Text>
                <Text style={styles.totalValue}>
                  -{formatPdfMoney(invoice.discountMinor, invoice.currency)}
                </Text>
              </View>
            ) : null}

            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Taxable Value</Text>
              <Text style={styles.totalValue}>
                {formatPdfMoney(taxableSubtotalMinor, invoice.currency)}
              </Text>
            </View>

            {invoice.shippingMinor > 0 ? (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Shipping & Handling</Text>
                <Text style={styles.totalValue}>
                  {formatPdfMoney(invoice.shippingMinor, invoice.currency)}
                </Text>
              </View>
            ) : null}

            {invoice.taxMode === "INTRA_STATE_GST" ? (
              <>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>CGST</Text>
                  <Text style={styles.totalValue}>
                    {formatPdfMoney(invoice.cgstMinor, invoice.currency)}
                  </Text>
                </View>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>SGST</Text>
                  <Text style={styles.totalValue}>
                    {formatPdfMoney(invoice.sgstMinor, invoice.currency)}
                  </Text>
                </View>
              </>
            ) : invoice.taxMode === "INTER_STATE_GST" ? (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>IGST</Text>
                <Text style={styles.totalValue}>
                  {formatPdfMoney(invoice.igstMinor, invoice.currency)}
                </Text>
              </View>
            ) : (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>IGST (LUT 0%)</Text>
                <Text style={styles.totalValue}>{formatPdfMoney(0, invoice.currency)}</Text>
              </View>
            )}

            <View style={styles.grandTotalDivider} />
            <View style={styles.grandTotalLine}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>
              <Text style={styles.grandTotalValue}>
                {formatPdfMoney(invoice.totalMinor, invoice.currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Footer & Authorized Signatory */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerNote}>
            This is a computer-generated statutory invoice issued by {invoice.sellerLegalName} for
            Financial Year {invoice.financialYear} and does not require a physical signature.
          </Text>
          <View style={styles.signatoryBlock}>
            <Text style={styles.signatoryOrg}>For Evexta Innovations Pvt. Ltd.</Text>
            <Text style={styles.signatoryLine}>Authorized Signatory</Text>
            <Text style={styles.signatoryMotto}>
              Evexta Innovations Pvt. Ltd. — Your Faith. Our Responsibility.
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

/**
 * Renders a branded Vidhividhan GST Tax Invoice or USD Export Receipt into a PDF Buffer.
 */
export async function renderInvoicePdfBuffer(invoice: InvoiceDto): Promise<Buffer> {
  const docElement = React.createElement(InvoicePdfDocument, {
    invoice,
  }) as unknown as React.ReactElement<DocumentProps>;
  return renderToBuffer(docElement);
}
