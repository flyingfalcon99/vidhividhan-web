import * as React from "react";
import { Button, Hr, Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";
import type {
  AstrologyConsultationPayload,
  BookingArchetype,
  SankalpDataPayload,
} from "@/db/schema/booking";

export interface BookingConfirmedEmailProps {
  customerName: string;
  bookingCode: string;
  orderNumber: string;
  itemTitle: string;
  variantName: string;
  archetype: BookingArchetype;
  slotDate?: string | null;
  startTimeIst?: string | null;
  endTimeIst?: string | null;
  muhuratLabel?: string | null;
  sankalpData?: SankalpDataPayload | null;
  astrologyData?: AstrologyConsultationPayload | null;
  hasVastuFloorplan?: boolean;
  bookingUrl: string;
}

export function BookingConfirmedEmail({
  customerName,
  bookingCode,
  orderNumber,
  itemTitle,
  variantName,
  archetype,
  slotDate,
  startTimeIst,
  endTimeIst,
  muhuratLabel,
  sankalpData,
  astrologyData,
  hasVastuFloorplan,
  bookingUrl,
}: BookingConfirmedEmailProps) {
  const isConsultation = archetype === "CONSULTATION";
  const slotLine =
    slotDate && startTimeIst && endTimeIst
      ? `${slotDate} · ${startTimeIst} – ${endTimeIst} IST`
      : "Slot confirmation in progress";

  return (
    <BaseEmailLayout
      preview={`Booking ${bookingCode} confirmed for ${itemTitle}${slotDate ? ` on ${slotDate}` : ""}`}
    >
      <Text style={styles.eyebrow}>
        {isConsultation ? "CONSULTATION CONFIRMED" : "RITUAL SANKALP CONFIRMED"}
      </Text>
      <Text style={styles.heading}>Namaste {customerName}, your booking is scheduled</Text>
      <Text style={styles.intro}>
        We have received your intake details and locked your auspicious slot for{" "}
        <strong>{itemTitle}</strong> ({variantName}).
      </Text>

      <Section style={styles.card}>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Booking Code:</span>{" "}
          <span style={styles.code}>{bookingCode}</span>
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Order Reference:</span> {orderNumber}
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Scheduled Slot:</span> {slotLine}
        </Text>
        {muhuratLabel ? (
          <Text style={styles.cardRow}>
            <span style={styles.label}>Muhurat Window:</span> {muhuratLabel}
          </Text>
        ) : null}
      </Section>

      {sankalpData ? (
        <Section style={styles.detailBox}>
          <Text style={styles.detailTitle}>Sankalp Details Recorded</Text>
          <Text style={styles.detailLine}>
            <strong>Participant:</strong> {sankalpData.devoteeName}
          </Text>
          <Text style={styles.detailLine}>
            <strong>Gotra:</strong> {sankalpData.gotra}
            {sankalpData.gotraNotKnown ? " (Kashyap Gotra selected)" : ""}
          </Text>
          {sankalpData.relation ? (
            <Text style={styles.detailLine}>
              <strong>Booking For:</strong> {sankalpData.relation}
            </Text>
          ) : null}
          {sankalpData.placeOfBirth ? (
            <Text style={styles.detailLine}>
              <strong>Place of Birth:</strong> {sankalpData.placeOfBirth}
            </Text>
          ) : null}
          {sankalpData.currentLocation ? (
            <Text style={styles.detailLine}>
              <strong>Current Location:</strong> {sankalpData.currentLocation}
            </Text>
          ) : null}
        </Section>
      ) : null}

      {astrologyData && (astrologyData.dob || astrologyData.tob || astrologyData.pob) ? (
        <Section style={styles.detailBox}>
          <Text style={styles.detailTitle}>Birth Chart Details</Text>
          {astrologyData.dob ? (
            <Text style={styles.detailLine}>
              <strong>Date of Birth:</strong> {astrologyData.dob}
            </Text>
          ) : null}
          {astrologyData.tob ? (
            <Text style={styles.detailLine}>
              <strong>Time of Birth:</strong> {astrologyData.tob} ({astrologyData.timezone ?? "IST"}
              )
            </Text>
          ) : null}
          {astrologyData.pob ? (
            <Text style={styles.detailLine}>
              <strong>Place of Birth:</strong> {astrologyData.pob}
            </Text>
          ) : null}
        </Section>
      ) : null}

      {hasVastuFloorplan ? (
        <Text style={styles.note}>
          Your Vastu floorplan has been securely uploaded to our private vault for your acharya to
          review prior to the session.
        </Text>
      ) : null}

      <Section style={styles.ctaWrap}>
        <Button href={bookingUrl} style={styles.button}>
          View Booking Details
        </Button>
      </Section>

      <Hr style={styles.divider} />
      <Text style={styles.footNote}>
        We will send you reminder emails 24 hours and 2 hours before your scheduled{" "}
        {isConsultation ? "consultation" : "ritual"} along with your live joining instructions.
      </Text>
    </BaseEmailLayout>
  );
}

const styles = {
  eyebrow: {
    color: "#b85314",
    fontSize: "11px",
    fontWeight: "700",
    letterSpacing: "0.12em",
    margin: "0 0 8px",
  },
  heading: {
    color: "#2b120c",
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
    backgroundColor: "#fff2e6",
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
    color: "#7a4e3d",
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
    fontSize: "13px",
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
  note: {
    color: "#4d3830",
    fontSize: "13px",
    lineHeight: "20px",
    margin: "0 0 18px",
  },
  ctaWrap: {
    textAlign: "center" as const,
    margin: "22px 0",
  },
  button: {
    backgroundColor: "#b85314",
    borderRadius: "8px",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: "700",
    padding: "12px 24px",
    textDecoration: "none",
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
