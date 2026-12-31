import * as React from "react";
import { Button, Hr, Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";
import type { FulfillmentKind, FulfillmentStatus } from "@/db/schema/operations";

export interface OrderShippedEmailProps {
  customerName: string;
  orderNumber: string;
  fulfillmentKind: FulfillmentKind;
  status: FulfillmentStatus;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  notes?: string | null;
  itemsSummary?: string[];
  accountUrl?: string;
}

const STATUS_LABELS: Record<FulfillmentStatus, string> = {
  PACKING: "Being Prepared & Packed",
  DISPATCHED: "Dispatched",
  IN_TRANSIT: "In Transit",
  DELIVERED: "Delivered",
  RTO: "Returned to Origin",
};

function getHeadingCopy(
  fulfillmentKind: FulfillmentKind,
  status: FulfillmentStatus,
  customerName: string
): { eyebrow: string; heading: string; intro: string } {
  const isPrasadam = fulfillmentKind === "PRASADAM_DISPATCH";
  const itemLabel = isPrasadam ? "sacred Puja Prasadam" : "Pooja Samagri order";

  if (status === "DELIVERED") {
    return {
      eyebrow: isPrasadam ? "PRASADAM DELIVERED" : "SAMAGRI DELIVERED",
      heading: `Namaste ${customerName}, your ${itemLabel} has been delivered`,
      intro: isPrasadam
        ? "May the blessings of your completed ritual bring peace and prosperity to your home. Your blessed Prasadam package has been marked as delivered."
        : "Your Vidhividhan Pooja Samagri package has been delivered. We hope every item arrives in sacred condition.",
    };
  }

  if (status === "IN_TRANSIT") {
    return {
      eyebrow: isPrasadam ? "PRASADAM IN TRANSIT" : "SAMAGRI IN TRANSIT",
      heading: `Namaste ${customerName}, your ${itemLabel} is on its way`,
      intro: isPrasadam
        ? "Your blessed Puja Prasadam is currently in transit with our courier partner."
        : "Your Vidhividhan Pooja Samagri shipment is currently in transit with our courier partner.",
    };
  }

  if (status === "PACKING") {
    return {
      eyebrow: isPrasadam ? "PREPARING PRASADAM" : "PACKING YOUR SAMAGRI",
      heading: `Namaste ${customerName}, we are preparing your ${itemLabel}`,
      intro: isPrasadam
        ? "Our temple operations team is carefully packing your sacred Puja Prasadam for dispatch."
        : "Our fulfillment team is carefully verifying and packing your Pooja Samagri items.",
    };
  }

  if (status === "RTO") {
    return {
      eyebrow: isPrasadam ? "PRASADAM DELIVERY UPDATE" : "SHIPMENT DELIVERY UPDATE",
      heading: `Namaste ${customerName}, courier update for order ${isPrasadam ? "Prasadam" : "Samagri"}`,
      intro:
        "Our courier partner reported that the package could not be delivered and is returning to origin. Our support team will reach out to coordinate re-dispatch.",
    };
  }

  return {
    eyebrow: isPrasadam ? "PRASADAM DISPATCHED" : "SAMAGRI SHIPPED",
    heading: `Namaste ${customerName}, your ${itemLabel} has been dispatched`,
    intro: isPrasadam
      ? "Following the completion of your sacred ritual, your blessed Puja Prasadam has been lovingly packed and dispatched."
      : "Your Vidhividhan Pooja Samagri package has been handed over to our courier partner and is on its way to you.",
  };
}

export function OrderShippedEmail({
  customerName,
  orderNumber,
  fulfillmentKind,
  status,
  carrier,
  trackingNumber,
  trackingUrl,
  notes,
  itemsSummary,
  accountUrl,
}: OrderShippedEmailProps) {
  const isPrasadam = fulfillmentKind === "PRASADAM_DISPATCH";
  const statusLabel = STATUS_LABELS[status];
  const { eyebrow, heading, intro } = getHeadingCopy(fulfillmentKind, status, customerName);

  const previewText = `${isPrasadam ? "Prasadam" : "Samagri"} update (${statusLabel}) for Order ${orderNumber}${
    trackingNumber ? ` · Tracking ${trackingNumber}` : ""
  }`;

  const primaryCtaHref = trackingUrl || accountUrl || null;
  const primaryCtaLabel = trackingUrl ? "Track Your Shipment" : "View Order in My Account";

  return (
    <BaseEmailLayout preview={previewText}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.intro}>{intro}</Text>

      <Section style={styles.card}>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Order Number:</span>{" "}
          <span style={styles.code}>{orderNumber}</span>
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Dispatch Type:</span>{" "}
          {isPrasadam ? "Sacred Puja Prasadam Dispatch" : "Pooja Samagri Shipment"}
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Current Status:</span> <strong>{statusLabel}</strong>
        </Text>
        {carrier ? (
          <Text style={styles.cardRow}>
            <span style={styles.label}>Courier Partner:</span> {carrier}
          </Text>
        ) : null}
        {trackingNumber ? (
          <Text style={{ ...styles.cardRow, marginBottom: "0" }}>
            <span style={styles.label}>Tracking Number:</span>{" "}
            <span style={styles.code}>{trackingNumber}</span>
          </Text>
        ) : null}
      </Section>

      {itemsSummary && itemsSummary.length > 0 ? (
        <Section style={styles.detailBox}>
          <Text style={styles.detailTitle}>Order Summary</Text>
          {itemsSummary.map((line, index) => (
            <Text key={`${line}-${index}`} style={styles.detailLine}>
              • {line}
            </Text>
          ))}
        </Section>
      ) : null}

      {notes ? (
        <Section style={styles.detailBox}>
          <Text style={styles.detailTitle}>Dispatch Note</Text>
          <Text style={styles.detailLine}>{notes}</Text>
        </Section>
      ) : null}

      {primaryCtaHref ? (
        <Section style={styles.ctaWrap}>
          <Button href={primaryCtaHref} style={styles.button}>
            {primaryCtaLabel}
          </Button>
        </Section>
      ) : null}

      {trackingUrl && accountUrl ? (
        <Text style={styles.secondaryLinkWrap}>
          You can also check your full order &amp; invoice history anytime at{" "}
          <a href={accountUrl} style={styles.inlineLink}>
            My Vidhividhan Account
          </a>
          .
        </Text>
      ) : null}

      <Hr style={styles.divider} />
      <Text style={styles.footNote}>
        Need help with delivery? Reply to this email or raise a quick ticket from your Vidhividhan
        Account mentioning order <strong>{orderNumber}</strong>.
      </Text>
    </BaseEmailLayout>
  );
}

const styles = {
  eyebrow: {
    color: "#c25114",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "0.12em",
    margin: "0 0 8px",
  },
  heading: {
    color: "#4a1c12",
    fontSize: "20px",
    fontWeight: "700",
    lineHeight: "28px",
    margin: "0 0 12px",
  },
  intro: {
    color: "#4d3830",
    fontSize: "14px",
    lineHeight: "22px",
    margin: "0 0 20px",
  },
  card: {
    backgroundColor: "#fef2e2",
    border: "1px solid #f0cba8",
    borderRadius: "10px",
    padding: "16px 18px",
    marginBottom: "18px",
  },
  cardRow: {
    color: "#3b231b",
    fontSize: "14px",
    lineHeight: "22px",
    margin: "0 0 6px",
  },
  label: {
    color: "#6f4a3d",
    fontWeight: "600",
  },
  code: {
    fontFamily: "Consolas, 'Courier New', monospace",
    fontWeight: "700",
    color: "#9a3412",
  },
  detailBox: {
    backgroundColor: "#fdf8f0",
    border: "1px solid #e8d8c3",
    borderRadius: "10px",
    padding: "14px 18px",
    marginBottom: "16px",
  },
  detailTitle: {
    color: "#4a1c12",
    fontSize: "12px",
    fontWeight: "700",
    margin: "0 0 8px",
    textTransform: "uppercase" as const,
    letterSpacing: "0.06em",
  },
  detailLine: {
    color: "#4d3830",
    fontSize: "13px",
    lineHeight: "20px",
    margin: "0 0 4px",
  },
  ctaWrap: {
    textAlign: "center" as const,
    margin: "22px 0 16px",
  },
  button: {
    backgroundColor: "#c25114",
    borderRadius: "8px",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: "700",
    padding: "12px 24px",
    textDecoration: "none",
  },
  secondaryLinkWrap: {
    color: "#6f4a3d",
    fontSize: "12.5px",
    lineHeight: "19px",
    textAlign: "center" as const,
    margin: "0 0 18px",
  },
  inlineLink: {
    color: "#c25114",
    fontWeight: "600",
    textDecoration: "underline",
  },
  divider: {
    borderColor: "#e8d8c3",
    margin: "18px 0 14px",
  },
  footNote: {
    color: "#6f4a3d",
    fontSize: "12px",
    lineHeight: "19px",
    margin: "0",
  },
};
