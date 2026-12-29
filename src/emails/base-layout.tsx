import * as React from "react";
import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";

interface BaseEmailLayoutProps {
  preview: string;
  children: React.ReactNode;
}

export function BaseEmailLayout({ preview, children }: BaseEmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header}>
            <Text style={styles.brand}>VIDHIVIDHAN</Text>
            <Text style={styles.tagline}>
              Authentic Vedic Rituals · Astrology · Sacred Essentials
            </Text>
          </Section>

          <Section style={styles.content}>{children}</Section>

          <Hr style={styles.hr} />
          <Section style={styles.footer}>
            <Text style={styles.footerText}>
              Vidhividhan · Operated by Evexta Innovations Pvt. Ltd.
              <br />
              If you did not request this email, you may safely ignore it.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: "#faf8f5",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    padding: "24px 0",
  },
  container: {
    backgroundColor: "#ffffff",
    border: "1px solid #e5dfd5",
    borderRadius: "12px",
    margin: "0 auto",
    maxWidth: "560px",
    overflow: "hidden",
  },
  header: {
    backgroundColor: "#181c2e",
    padding: "24px 28px",
  },
  brand: {
    color: "#ffffff",
    fontSize: "20px",
    fontWeight: "700",
    letterSpacing: "0.08em",
    margin: "0",
  },
  tagline: {
    color: "#f3a65d",
    fontSize: "12px",
    margin: "4px 0 0",
  },
  content: {
    padding: "28px",
  },
  hr: {
    borderColor: "#e5dfd5",
    margin: "0",
  },
  footer: {
    padding: "16px 28px",
    backgroundColor: "#faf8f5",
  },
  footerText: {
    color: "#6e758d",
    fontSize: "12px",
    lineHeight: "18px",
    margin: "0",
  },
};
