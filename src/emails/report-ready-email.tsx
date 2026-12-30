import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";

export interface ReportReadyEmailProps {
  devoteeName: string;
  reportTitle: string;
  entitlementCode: string;
  ascendant: string;
  moonSign: string;
  nakshatra: string;
  chartStyle: "NORTH_INDIAN" | "SOUTH_INDIAN";
  reportsUrl: string;
}

export function ReportReadyEmail({
  devoteeName,
  reportTitle,
  entitlementCode,
  ascendant,
  moonSign,
  nakshatra,
  chartStyle,
  reportsUrl,
}: ReportReadyEmailProps) {
  const styleLabel = chartStyle === "SOUTH_INDIAN" ? "South Indian" : "North Indian";

  return (
    <BaseEmailLayout preview={`Your ${reportTitle} (${entitlementCode}) is ready to download`}>
      <Text style={{ fontSize: "20px", fontWeight: 700, color: "#4a1c12", margin: "0 0 10px" }}>
        Namaste {devoteeName}, Your Vedic Astrology Report Is Ready
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "22px", color: "#4b3830", margin: "0 0 18px" }}>
        Your personalized <strong>{reportTitle}</strong> ({styleLabel} chart style) has been
        prepared by the Vidhividhan Jyotish engine and is now unlocked in your account library.
      </Text>

      <Section
        style={{
          backgroundColor: "#fdf8f0",
          border: "1px solid #e8d8c3",
          borderLeft: "4px solid #c25114",
          borderRadius: "8px",
          padding: "16px 18px",
          marginBottom: "22px",
        }}
      >
        <Text
          style={{
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#c25114",
            margin: "0 0 8px",
          }}
        >
          Kundli Summary · Ref {entitlementCode}
        </Text>
        <Text style={{ fontSize: "13.5px", lineHeight: "22px", color: "#261611", margin: "0" }}>
          <strong>Ascendant (Lagna):</strong> {ascendant}
          <br />
          <strong>Moon Sign (Rashi):</strong> {moonSign}
          <br />
          <strong>Janma Nakshatra:</strong> {nakshatra}
        </Text>
      </Section>

      <Section style={{ textAlign: "center", marginBottom: "20px" }}>
        <Button
          href={reportsUrl}
          style={{
            backgroundColor: "#c25114",
            color: "#ffffff",
            fontSize: "14px",
            fontWeight: 700,
            textDecoration: "none",
            borderRadius: "8px",
            padding: "12px 24px",
            display: "inline-block",
          }}
        >
          Download Your Report PDF
        </Button>
      </Section>

      <Text style={{ fontSize: "12.5px", lineHeight: "19px", color: "#6f4a3d", margin: "0" }}>
        For your privacy, download links are protected by account verification and expire
        automatically after 5 minutes. Visit your Reports Library anytime at{" "}
        <a href={reportsUrl} style={{ color: "#c25114" }}>
          {reportsUrl}
        </a>
        .
      </Text>
    </BaseEmailLayout>
  );
}
