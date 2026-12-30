import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { isGoogleOAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <AuthShell
      activeTab="login"
      heading="Welcome to Vidhividhan"
      subheading="Sign in to manage your booked pujas, Sankalp profiles, and GST invoices."
    >
      <LoginForm googleEnabled={isGoogleOAuthConfigured()} />
    </AuthShell>
  );
}
