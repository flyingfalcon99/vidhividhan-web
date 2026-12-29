import * as React from "react";
import { Section, Text } from "@react-email/components";
import { BaseEmailLayout } from "./base-layout";

export type OtpPurpose = "sign-in" | "email-verification" | "forget-password" | "change-email";

interface OtpEmailProps {
  otp: string;
  purpose: OtpPurpose;
}

const COPY: Record<OtpPurpose, { heading: string; intro: string }> = {
  "sign-in": {
    heading: "Your Vidhividhan Sign-In Code",
    intro:
      "Use the one-time verification code below to securely sign in to your Vidhividhan account:",
  },
  "email-verification": {
    heading: "Verify Your Email Address",
    intro: "Enter the verification code below to confirm your email address on Vidhividhan:",
  },
  "forget-password": {
    heading: "Reset Your Vidhividhan Password",
    intro: "Use the verification code below to reset your password:",
  },
  "change-email": {
    heading: "Confirm Your Email Change",
    intro: "Use the verification code below to confirm updating your email address on Vidhividhan:",
  },
};

export function OtpEmail({ otp, purpose }: OtpEmailProps) {
  const { heading, intro } = COPY[purpose] ?? COPY["sign-in"];

  return (
    <BaseEmailLayout preview={`Your Vidhividhan code is ${otp}`}>
      <Text style={{ fontSize: "20px", fontWeight: 700, color: "#181c2e", margin: "0 0 12px" }}>
        {heading}
      </Text>
      <Text style={{ fontSize: "14px", lineHeight: "22px", color: "#4b5268", margin: "0 0 20px" }}>
        {intro}
      </Text>
      <Section
        style={{
          backgroundColor: "#fff2e6",
          border: "1px solid #fed7aa",
          borderRadius: "10px",
          padding: "18px",
          textAlign: "center",
          marginBottom: "20px",
        }}
      >
        <Text
          style={{
            fontSize: "30px",
            fontWeight: 800,
            letterSpacing: "0.28em",
            color: "#b85314",
            margin: "0",
            fontFamily: "Consolas, 'Courier New', monospace",
          }}
        >
          {otp}
        </Text>
      </Section>
      <Text style={{ fontSize: "13px", color: "#6e758d", margin: "0" }}>
        This code expires in 5 minutes. Never share this code with anyone.
      </Text>
    </BaseEmailLayout>
  );
}
