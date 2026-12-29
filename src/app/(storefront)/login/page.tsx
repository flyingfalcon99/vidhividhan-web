import type { Metadata } from "next";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";
import { isGoogleOAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <Card>
        <div className="mb-6 text-center">
          <CardTitle className="text-2xl">Welcome to Vidhividhan</CardTitle>
          <CardDescription className="mt-1.5">
            Sign in to view your booked pujas, Sankalp details, and GST invoices.
          </CardDescription>
        </div>
        <LoginForm googleEnabled={isGoogleOAuthConfigured()} />
      </Card>
    </div>
  );
}
