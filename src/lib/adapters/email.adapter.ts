import type * as React from "react";
import { Resend, type CreateEmailOptions } from "resend";
import { getEnv } from "@/lib/env";

export interface EmailAttachment {
  filename: string;
  content: Buffer | string;
  contentType?: string;
}

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  react?: React.ReactElement;
  html?: string;
  text?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  idempotencyKey?: string;
}

export interface SendEmailResult {
  id: string;
  provider: "resend" | "console";
}

export interface EmailProvider {
  send(input: SendEmailInput): Promise<SendEmailResult>;
}

const MAX_RETRIES = 3;

function isRetryableStatus(statusCode: number | null | undefined): boolean {
  if (!statusCode) return true; // network/unknown transient failure
  return statusCode === 429 || statusCode >= 500;
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

class ResendEmailProvider implements EmailProvider {
  private client: Resend;
  private defaultFrom: string;

  constructor(apiKey: string, defaultFrom: string) {
    this.client = new Resend(apiKey);
    this.defaultFrom = defaultFrom;
  }

  async send(input: SendEmailInput): Promise<SendEmailResult> {
    const base = {
      from: this.defaultFrom,
      to: input.to,
      subject: input.subject,
      replyTo: input.replyTo,
      ...(input.attachments && input.attachments.length > 0
        ? {
            attachments: input.attachments.map((att) => ({
              filename: att.filename,
              content: att.content,
              contentType: att.contentType,
            })),
          }
        : {}),
    };

    let payload: CreateEmailOptions;
    if (input.react) {
      payload = { ...base, react: input.react, text: input.text };
    } else if (input.html) {
      payload = { ...base, html: input.html, text: input.text };
    } else if (input.text) {
      payload = { ...base, text: input.text };
    } else {
      throw new Error("Email payload must include at least one of react, html, or text.");
    }

    const requestOptions = input.idempotencyKey
      ? { idempotencyKey: input.idempotencyKey.slice(0, 256) }
      : undefined;

    let lastErrorMessage = "Unknown error";

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const { data, error } = await this.client.emails.send(payload, requestOptions);

        if (!error && data) {
          return { id: data.id, provider: "resend" };
        }

        lastErrorMessage = error?.message ?? "Unknown error";
        const statusCode = (error as { statusCode?: number | null } | null)?.statusCode;

        // Only retry transient 429/5xx errors; never retry 4xx validation/auth errors
        if (attempt < MAX_RETRIES && isRetryableStatus(statusCode)) {
          await sleep(500 * Math.pow(2, attempt));
          continue;
        }

        throw new Error(`Resend delivery failed: ${lastErrorMessage}`);
      } catch (err) {
        if (err instanceof Error && err.message.startsWith("Resend delivery failed:")) {
          throw err;
        }
        lastErrorMessage = err instanceof Error ? err.message : String(err);
        if (attempt < MAX_RETRIES) {
          await sleep(500 * Math.pow(2, attempt));
          continue;
        }
        throw new Error(`Resend delivery failed: ${lastErrorMessage}`);
      }
    }

    throw new Error(`Resend delivery failed: ${lastErrorMessage}`);
  }
}

class ConsoleEmailProvider implements EmailProvider {
  async send(input: SendEmailInput): Promise<SendEmailResult> {
    console.info("[Email:DevFallback]", {
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
    return { id: `dev-${Date.now()}`, provider: "console" };
  }
}

let cachedEmailProvider: EmailProvider | null = null;

/**
 * Vendor-agnostic email adapter.
 * Defaults to Resend when RESEND_API_KEY is configured; can be swapped to Amazon SES
 * at high volume (>50k/mo) by replacing only this provider implementation.
 */
export function getEmailProvider(): EmailProvider {
  if (cachedEmailProvider) return cachedEmailProvider;
  const env = getEnv();

  if (env.RESEND_API_KEY) {
    cachedEmailProvider = new ResendEmailProvider(env.RESEND_API_KEY, env.EMAIL_FROM);
  } else {
    cachedEmailProvider = new ConsoleEmailProvider();
  }

  return cachedEmailProvider;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  return getEmailProvider().send(input);
}
