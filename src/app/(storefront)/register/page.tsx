import type { Metadata } from "next";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <Card>
        <div className="mb-6 text-center">
          <CardTitle className="text-2xl">Create Your Account</CardTitle>
          <CardDescription className="mt-1.5">
            Save your family Gotra profiles, track upcoming rituals, and download invoices.
          </CardDescription>
        </div>
        <RegisterForm />
      </Card>
    </div>
  );
}
