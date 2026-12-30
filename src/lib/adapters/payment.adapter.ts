import crypto from "node:crypto";
import type { PaymentProviderName } from "@/db/schema/commerce";
import { getEnv, isRazorpayConfigured } from "@/lib/env";
import type { SupportedCurrency } from "@/lib/utils";

export interface CreatePaymentOrderInput {
  amountMinor: number;
  currency: SupportedCurrency;
  receipt: string;
  notes?: Record<string, string>;
}

export interface CreatePaymentOrderResult {
  provider: PaymentProviderName;
  providerOrderId: string;
  amountMinor: number;
  currency: SupportedCurrency;
  keyId: string;
  /** Present only for SimulatedPaymentProvider to enable 1-click dev/staging checkout */
  simulatedPaymentId?: string;
  /** Present only for SimulatedPaymentProvider to enable 1-click dev/staging checkout */
  simulatedSignature?: string;
}

export interface VerifyCheckoutSignatureInput {
  providerOrderId: string;
  providerPaymentId: string;
  signature: string;
}

export interface RefundPaymentInput {
  providerPaymentId: string;
  amountMinor?: number;
  notes?: Record<string, string>;
}

export interface RefundPaymentResult {
  provider: PaymentProviderName;
  refundId: string;
  status: string;
  amountMinor: number;
}

export interface PaymentProvider {
  readonly providerName: PaymentProviderName;
  createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult>;
  verifyCheckoutSignature(input: VerifyCheckoutSignatureInput): boolean;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
  refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult>;
}

const SIMULATED_DEV_FALLBACK_SECRET = "vidhividhan-dev-simulated-payment-secret";

/**
 * Computes a lowercase hex HMAC-SHA256 digest.
 */
export function computeHmacSha256Hex(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

/**
 * Pure constant-time HMAC-SHA256 signature verification helper (Razorpay checkout & webhooks).
 * Safe against timing attacks and length-mismatch exceptions.
 */
export function verifyRazorpayHmacSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!secret || !signature) {
    return false;
  }

  const expectedHex = computeHmacSha256Hex(payload, secret);
  const providedHex = signature.trim();

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(providedHex, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
}

interface RazorpayRefundResponse {
  id: string;
  amount: number;
  status: string;
}

export class RazorpayPaymentProvider implements PaymentProvider {
  readonly providerName = "razorpay" as const;
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor(config: { keyId: string; keySecret: string; webhookSecret?: string }) {
    this.keyId = config.keyId;
    this.keySecret = config.keySecret;
    this.webhookSecret = config.webhookSecret ?? "";
  }

  private getAuthHeader(): string {
    const token = Buffer.from(`${this.keyId}:${this.keySecret}`, "utf8").toString("base64");
    return `Basic ${token}`;
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: this.getAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountMinor,
        currency: input.currency,
        receipt: input.receipt.slice(0, 40),
        notes: input.notes ?? {},
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Razorpay createOrder failed (${response.status}): ${errorText || response.statusText}`
      );
    }

    const data = (await response.json()) as RazorpayOrderResponse;
    return {
      provider: this.providerName,
      providerOrderId: data.id,
      amountMinor: typeof data.amount === "number" ? data.amount : input.amountMinor,
      currency: input.currency,
      keyId: this.keyId,
    };
  }

  verifyCheckoutSignature(input: VerifyCheckoutSignatureInput): boolean {
    const payload = `${input.providerOrderId}|${input.providerPaymentId}`;
    return verifyRazorpayHmacSignature(payload, input.signature, this.keySecret);
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    if (!this.webhookSecret) {
      return false;
    }
    return verifyRazorpayHmacSignature(rawBody, signature, this.webhookSecret);
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const body: Record<string, unknown> = {};
    if (typeof input.amountMinor === "number" && input.amountMinor > 0) {
      body.amount = input.amountMinor;
    }
    if (input.notes) {
      body.notes = input.notes;
    }

    const response = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(input.providerPaymentId)}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: this.getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Razorpay refundPayment failed (${response.status}): ${errorText || response.statusText}`
      );
    }

    const data = (await response.json()) as RazorpayRefundResponse;
    return {
      provider: this.providerName,
      refundId: data.id,
      status: data.status ?? "processed",
      amountMinor: typeof data.amount === "number" ? data.amount : (input.amountMinor ?? 0),
    };
  }
}

export class SimulatedPaymentProvider implements PaymentProvider {
  readonly providerName = "simulated" as const;
  private readonly secret: string;
  private readonly webhookSecret: string;

  constructor(config?: { secret?: string; webhookSecret?: string }) {
    const resolvedSecret = config?.secret?.trim() || SIMULATED_DEV_FALLBACK_SECRET;
    this.secret = resolvedSecret;
    this.webhookSecret = config?.webhookSecret?.trim() || resolvedSecret;
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    const providerOrderId = `sim_order_${crypto.randomBytes(10).toString("hex")}`;
    const simulatedPaymentId = `sim_pay_${crypto.randomBytes(10).toString("hex")}`;
    const simulatedSignature = computeHmacSha256Hex(
      `${providerOrderId}|${simulatedPaymentId}`,
      this.secret
    );

    return {
      provider: this.providerName,
      providerOrderId,
      amountMinor: input.amountMinor,
      currency: input.currency,
      keyId: "sim_key_dev",
      simulatedPaymentId,
      simulatedSignature,
    };
  }

  verifyCheckoutSignature(input: VerifyCheckoutSignatureInput): boolean {
    const payload = `${input.providerOrderId}|${input.providerPaymentId}`;
    return verifyRazorpayHmacSignature(payload, input.signature, this.secret);
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    return verifyRazorpayHmacSignature(rawBody, signature, this.webhookSecret);
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    return {
      provider: this.providerName,
      refundId: `sim_rfnd_${crypto.randomBytes(8).toString("hex")}`,
      status: "processed",
      amountMinor: input.amountMinor ?? 0,
    };
  }
}

/**
 * Returns the active payment provider:
 * - `RazorpayPaymentProvider` when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured.
 * - `SimulatedPaymentProvider` otherwise (for seamless local dev & Vercel staging testing).
 */
export function getPaymentProvider(providerOverride?: PaymentProviderName): PaymentProvider {
  const env = getEnv();

  if (providerOverride === "simulated") {
    return new SimulatedPaymentProvider({
      secret: env.BETTER_AUTH_SECRET,
      webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || env.BETTER_AUTH_SECRET,
    });
  }

  if (providerOverride === "razorpay" || isRazorpayConfigured()) {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new Error(
        "Razorpay payment provider requested but RAZORPAY_KEY_ID/SECRET are not set."
      );
    }
    return new RazorpayPaymentProvider({
      keyId: env.RAZORPAY_KEY_ID,
      keySecret: env.RAZORPAY_KEY_SECRET,
      webhookSecret: env.RAZORPAY_WEBHOOK_SECRET,
    });
  }

  return new SimulatedPaymentProvider({
    secret: env.BETTER_AUTH_SECRET,
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || env.BETTER_AUTH_SECRET,
  });
}
