import { z } from "zod";

const emptyToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.preprocess(
    emptyToUndefined,
    z.string().url().default("http://localhost:3000")
  ),
  DATABASE_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),
  REDIS_URL: z.string().optional().default(""),
  BETTER_AUTH_SECRET: z.string().optional().default(""),
  BETTER_AUTH_URL: z.preprocess(
    emptyToUndefined,
    z.string().url().default("http://localhost:3000")
  ),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.preprocess(
    emptyToUndefined,
    z.string().default("Vidhividhan <onboarding@resend.dev>")
  ),
  R2_ACCOUNT_ID: z.string().optional().default(""),
  R2_ACCESS_KEY_ID: z.string().optional().default(""),
  R2_SECRET_ACCESS_KEY: z.string().optional().default(""),
  R2_BUCKET_NAME: z.preprocess(emptyToUndefined, z.string().default("vidhividhan-media")),
  R2_PUBLIC_URL: z.string().optional().default(""),
  CRON_SECRET: z.string().optional().default(""),
  EXCHANGERATE_API_KEY: z.string().optional().default(""),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().optional().default(""),
  SELLER_STATE_CODE: z.preprocess(emptyToUndefined, z.string().default("HR")),
  SELLER_GSTIN: z.preprocess(emptyToUndefined, z.string().default("06AAECE1234F1Z5")),
  SELLER_LEGAL_NAME: z.preprocess(
    emptyToUndefined,
    z.string().default("Evexta Innovations Pvt. Ltd. (Vidhividhan)")
  ),
  SELLER_ADDRESS: z.preprocess(
    emptyToUndefined,
    z.string().default("Gurugram, Haryana 122002, India")
  ),
  PROKERALA_CLIENT_ID: z.string().optional().default(""),
  PROKERALA_CLIENT_SECRET: z.string().optional().default(""),
  PROKERALA_MODE: z.preprocess(
    emptyToUndefined,
    z.enum(["sandbox", "production"]).default("sandbox")
  ),
  MSG91_AUTH_KEY: z.string().optional().default(""),
  MSG91_TEMPLATE_ID: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration. Check .env.local against .env.example.");
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isGoogleOAuthConfigured(): boolean {
  const env = getEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export function isR2Configured(): boolean {
  const env = getEnv();
  return Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY);
}

export function isRazorpayConfigured(): boolean {
  const env = getEnv();
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}
