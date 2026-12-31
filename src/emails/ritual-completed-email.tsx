import * as React from "react";
import { Button, Hr, Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";
import type { BookingArchetype } from "@/db/schema/booking";
import type { DeliverableKind } from "@/db/schema/operations";

export interface RitualCompletedEmailProps {
  customerName: string;
  bookingCode: string;
  itemTitle: string;
  variantName?: string | null;
  archetype: BookingArchetype;
  deliverableKind: DeliverableKind;
  deliverableTitle: string;
  deliverableUrl?: string | null;
  devoteeName?: string | null;
  gotra?: string | null;
  markedCompleted?: boolean;
  bookingsUrl: string;
}

const DELIVERABLE_KIND_LABELS: Record<DeliverableKind, string> = {
  PHOTO: "Puja Completion Photo",
  VIDEO: "Ritual Video Recording",
  PDF_REPORT: "Consultation / Vastu PDF Report",
  LIVESTREAM_LINK: "Live Darshan / Session Link",
};

export function RitualCompletedEmail({
  customerName,
  bookingCode,
  itemTitle,
  variantName,
  archetype,
  deliverableKind,
  deliverableTitle,
  deliverableUrl,
  devoteeName,
  gotra,
  markedCompleted = false,
  bookingsUrl,
}: RitualCompletedEmailProps) {
  const isConsultation = archetype === "CONSULTATION";
  const kindLabel = DELIVERABLE_KIND_LABELS[deliverableKind] ?? deliverableKind;

  const eyebrow = markedCompleted
    ? isConsultation
      ? "CONSULTATION COMPLETED"
      : "PUJA RITUAL COMPLETED"
    : "NEW RITUAL DELIVERABLE READY";

  const heading = markedCompleted
    ? `Namaste ${customerName}, your ${isConsultation ? "consultation" : "sacred ritual"} is complete`
    : `Namaste ${customerName}, new ${kindLabel.toLowerCase()} is ready`;

  const previewText = `${kindLabel} uploaded for ${itemTitle} (${bookingCode})`;

  return (
    <BaseEmailLayout preview={previewText}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.intro}>
        Our Vedic operations team has uploaded <strong>{deliverableTitle}</strong> for your{" "}
        <strong>{itemTitle}</strong>
        {variantName ? ` (${variantName})` : ""}. You can view and access all ritual media and
        documents anytime from your Vidhividhan bookings portal.
      </Text>

      <Section style={styles.card}>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Booking Code:</span>{" "}
          <span style={styles.code}>{bookingCode}</span>
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Deliverable Type:</span> {kindLabel}
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Title:</span> {deliverableTitle}
        </Text>
        {devoteeName ? (
          <Text style={styles.cardRow}>
            <span style={styles.label}>Sankalp Devotee:</span> {devoteeName}
            {gotra ? ` · ${gotra} Gotra` : ""}
          </Text>
        ) : null}
      </Section>

      <Section style={styles.ctaWrap}>
        <Button href={bookingsUrl} style={styles.button}>
          Open My Bookings &amp; Media
        </Button>
      </Section>

      {deliverableUrl ? (
        <Section style={styles.secondaryLinkBox}>
          <Text style={styles.secondaryLinkLabel}>Direct Media / Session Link:</Text>
          <Text style={styles.secondaryLinkUrl}>
            <a href={deliverableUrl} style={styles.anchor}>
              {deliverableUrl}
            </a>
          </Text>
        </Section>
      ) : null}

      <Hr style={styles.divider} />
      <Text style={styles.footNote}>
        May divine blessings bring peace, harmony, and prosperity to you and your family. Need
        assistance? Reply to this email or visit your account portal at{" "}
        <a href={bookingsUrl} style={styles.anchor}>
          {bookingsUrl}
        </a>
        .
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
    backgroundColor: "#fdf8f0",
    border: "1px solid #e8d8c3",
    borderLeft: "4px solid #c25114",
    borderRadius: "10px",
    padding: "16px 18px",
    marginBottom: "20px",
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
    display: "inline-block",
  },
  secondaryLinkBox: {
    backgroundColor: "#fff2e6",
    border: "1px solid #f0cba8",
    borderRadius: "8px",
    padding: "12px 16px",
    marginBottom: "18px",
  },
  secondaryLinkLabel: {
    color: "#6f4a3d",
    fontSize: "12px",
    fontWeight: "700",
    margin: "0 0 4px",
  },
  secondaryLinkUrl: {
    fontSize: "12.5px",
    lineHeight: "18px",
    margin: "0",
    wordBreak: "break-all" as const,
  },
  anchor: {
    color: "#c25114",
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
