import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { getDb } from "@/db";
import * as authSchema from "@/db/schema/auth";
import { getEnv, isGoogleOAuthConfigured } from "@/lib/env";
import { sendEmail } from "@/lib/adapters/email.adapter";
import { OtpEmail, type OtpPurpose } from "@/emails/otp-email";

function createAuthInstance() {
  const env = getEnv();

  return betterAuth({
    appName: "Vidhividhan",
    baseURL: env.BETTER_AUTH_URL || env.NEXT_PUBLIC_APP_URL,
    secret: env.BETTER_AUTH_SECRET || "dev-only-insecure-secret-replace-in-env-local",
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: authSchema.user,
        session: authSchema.session,
        account: authSchema.account,
        verification: authSchema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    socialProviders: isGoogleOAuthConfigured()
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : undefined,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false, // Prevent users from self-assigning elevated roles on signup
        },
        phone: {
          type: "string",
          required: false,
        },
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 300,
        async sendVerificationOTP({ email, otp, type }) {
          const subjectMap: Record<OtpPurpose, string> = {
            "sign-in": "Your Vidhividhan Sign-In Code",
            "email-verification": "Verify Your Vidhividhan Email",
            "forget-password": "Reset Your Vidhividhan Password",
            "change-email": "Confirm Your Vidhividhan Email Change",
          };

          const purpose: OtpPurpose = type in subjectMap ? (type as OtpPurpose) : "sign-in";

          await sendEmail({
            to: email,
            subject: subjectMap[purpose],
            react: OtpEmail({ otp, purpose }),
            text: `Your Vidhividhan verification code is ${otp}. It expires in 5 minutes.`,
            idempotencyKey: `otp-${purpose}/${email.trim().toLowerCase()}-${otp}`,
          });
        },
      }),
      // Must remain the last plugin in Next.js App Router
      nextCookies(),
    ],
  });
}

type BetterAuthInstance = ReturnType<typeof createAuthInstance>;

const globalForAuth = globalThis as unknown as {
  vvAuth?: BetterAuthInstance;
};

/**
 * Lazy singleton so CI builds (`next build`) succeed even without a live DATABASE_URL.
 */
export function getAuth(): BetterAuthInstance {
  if (!globalForAuth.vvAuth) {
    globalForAuth.vvAuth = createAuthInstance();
  }
  return globalForAuth.vvAuth;
}
