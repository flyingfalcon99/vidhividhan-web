import { getEnv } from "@/lib/env";

export interface SendSmsOtpInput {
  phoneE164: string;
  otp: string;
  templateId?: string;
}

export interface SendSmsResult {
  sent: boolean;
  provider: "msg91" | "disabled";
  requestId?: string;
  reason?: string;
}

export interface SmsProvider {
  readonly name: string;
  readonly enabled: boolean;
  sendOtp(input: SendSmsOtpInput): Promise<SendSmsResult>;
}

/**
 * Vendor-agnostic MSG91 SMS Provider stub ready for future Better Auth `phoneNumber` plugin
 * activation and SMS life-event reminders once Indian DLT templates are approved.
 */
export class Msg91SmsProvider implements SmsProvider {
  readonly name = "msg91";
  readonly enabled: boolean;
  private readonly authKey: string;
  private readonly defaultTemplateId: string;

  constructor(options?: { authKey?: string; templateId?: string }) {
    const env = getEnv();
    this.authKey = options?.authKey ?? env.MSG91_AUTH_KEY;
    this.defaultTemplateId = options?.templateId ?? env.MSG91_TEMPLATE_ID;
    this.enabled = Boolean(this.authKey && this.defaultTemplateId);
  }

  async sendOtp(input: SendSmsOtpInput): Promise<SendSmsResult> {
    if (!this.enabled) {
      return {
        sent: false,
        provider: "disabled",
        reason: "MSG91 Mobile OTP is currently Coming Soon pending DLT template activation.",
      };
    }

    const templateId = input.templateId ?? this.defaultTemplateId;
    const mobile = input.phoneE164.replace(/^\+/, "");

    const res = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authkey: this.authKey,
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile,
        otp: input.otp,
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return {
        sent: false,
        provider: "msg91",
        reason: `MSG91 returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json().catch(() => ({}))) as { request_id?: string };
    return {
      sent: true,
      provider: "msg91",
      requestId: json.request_id,
    };
  }
}

let cachedSmsProvider: SmsProvider | null = null;

export function getSmsProvider(): SmsProvider {
  if (!cachedSmsProvider) {
    cachedSmsProvider = new Msg91SmsProvider();
  }
  return cachedSmsProvider;
}
