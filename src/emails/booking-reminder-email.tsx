import * as React from "react";
import { Button, Hr, Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";
import type { BookingArchetype } from "@/db/schema/booking";

export type ReminderWindowType = "24h" | "2h";

export interface BookingReminderEmailProps {
  customerName: string;
  bookingCode: string;
  itemTitle: string;
  variantName: string;
  archetype: BookingArchetype;
  reminderType: ReminderWindowType;
  slotDate?: string | null;
  startTimeIst?: string | null;
  endTimeIst?: string | null;
  muhuratLabel?: string | null;
  devoteeName?: string | null;
  gotra?: string | null;
  livestreamUrl?: string | null;
  bookingUrl: string;
}

export function BookingReminderEmail({
  customerName,
  bookingCode,
  itemTitle,
  variantName,
  archetype,
  reminderType,
  slotDate,
  startTimeIst,
  endTimeIst,
  muhuratLabel,
  devoteeName,
  gotra,
  livestreamUrl,
  bookingUrl,
}: BookingReminderEmailProps) {
  const isConsultation = archetype === "CONSULTATION";
  const isTwoHour = reminderType === "2h";
  const heading = isTwoHour ? `Starting soon: ${itemTitle}` : `Reminder for tomorrow: ${itemTitle}`;
  const eyebrow = isTwoHour ? "2-HOUR REMINDER" : "24-HOUR REMINDER";
  const slotLine =
    slotDate && startTimeIst && endTimeIst
      ? `${slotDate} · ${startTimeIst} – ${endTimeIst} IST`
      : "Scheduled per your booking";

  return (
    <BaseEmailLayout
      preview={`${isTwoHour ? "Starting in ~2 hours" : "Upcoming in 24 hours"}: ${itemTitle} (${bookingCode})`}
    >
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.intro}>
        Namaste {customerName}, your {isConsultation ? "consultation" : "Vedic ritual"} (
        <strong>{variantName}</strong>) is{" "}
        {isTwoHour ? "beginning in approximately 2 hours" : "scheduled within the next 24 hours"}.
      </Text>

      <Section style={styles.card}>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Booking Code:</span>{" "}
          <span style={styles.code}>{bookingCode}</span>
        </Text>
        <Text style={styles.cardRow}>
          <span style={styles.label}>Muhurat / Slot:</span> {slotLine}
        </Text>
        {muhuratLabel ? (
          <Text style={styles.cardRow}>
            <span style={styles.label}>Auspicious Window:</span> {muhuratLabel}
          </Text>
        ) : null}
        {devoteeName ? (
          <Text style={styles.cardRow}>
            <span style={styles.label}>Sankalp Participant:</span> {devoteeName}
            {gotra ? ` (${gotra} Gotra)` : ""}
          </Text>
        ) : null}
      </Section>

      <Section style={styles.tipsBox}>
        <Text style={styles.tipsTitle}>Preparation Checklist</Text>
        {isConsultation ? (
          <>
            <Text style={styles.tipItem}>
              • Keep your key questions ready so you make the most of your 1-on-1 session.
            </Text>
            <Text style={styles.tipItem}>
              • Join from a quiet space with a stable internet connection 5 minutes early.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.tipItem}>
              • Bathe and wear clean, traditional or comfortable sattvic attire before Sankalp.
            </Text>
            <Text style={styles.tipItem}>
              • Keep a small diya, incense, and a glass of clean water nearby if joining live.
            </Text>
          </>
        )}
      </Section>

      <Section style={styles.ctaWrap}>
        {livestreamUrl ? (
          <Button href={livestreamUrl} style={styles.button}>
            {isConsultation ? "Join Live Session" : "Join Live Pooja Stream"}
          </Button>
        ) : (
          <Button href={bookingUrl} style={styles.button}>
            Open Booking Dashboard
          </Button>
        )}
      </Section>

      <Hr style={styles.divider} />
      <Text style={styles.footNote}>
        Need assistance or a last-minute adjustment? Reply to this email or visit your booking page:{" "}
        {bookingUrl}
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
  tipsBox: {
    backgroundColor: "#fdf8f0",
    border: "1px solid #e8d8c3",
    borderRadius: "10px",
    padding: "14px 18px",
    marginBottom: "18px",
  },
  tipsTitle: {
    color: "#4a1c12",
    fontSize: "13px",
    fontWeight: "700",
    margin: "0 0 8px",
    textTransform: "uppercase" as const,
    letterSpacing: "0.06em",
  },
  tipItem: {
    color: "#4d3830",
    fontSize: "13px",
    lineHeight: "20px",
    margin: "0 0 6px",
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
