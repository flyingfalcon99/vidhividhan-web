import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { isGoogleOAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function RegisterPage() {
  return (
    <AuthShell
      activeTab="register"
      heading="Begin Your Spiritual Journey"
      subheading="Save family Gotra profiles, track upcoming pujas, and access digital reports."
    >
      <RegisterForm googleEnabled={isGoogleOAuthConfigured()} />
    </AuthShell>
  );
}
