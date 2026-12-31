"use client";

import * as React from "react";
import { CheckCircle2, KeyRound, Lock, Mail, Shield, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

export interface SecurityLoginPanelProps {
  email?: string;
  name?: string;
  emailVerified?: boolean;
  role?: string;
  connectedProviders?: string[];
}

export function SecurityLoginPanel({
  email = "",
  name = "",
  emailVerified = true,
  role = "customer",
  connectedProviders = [],
}: SecurityLoginPanelProps) {
  const hasGoogle = connectedProviders.some((p) => p.toLowerCase() === "google");

  return (
    <div className="space-y-6">
      {/* Account Identity Summary */}
      <Card className="border-saffron/25 bg-surface">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-saffron" />
              <CardTitle>Sign-In Identity &amp; Security</CardTitle>
            </div>
            <CardDescription>
              Manage how you sign in to Vidhividhan and review active authentication channels.
            </CardDescription>
          </div>
          <Badge variant="neutral" className="capitalize">
            {role} Account
          </Badge>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-border bg-canvas/70 px-4 py-3.5">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-ink-muted uppercase tracking-wide">
              Signed-In Email
            </p>
            <p className="text-base font-semibold text-ink">
              {email || "Authenticated Devotee Session"}
            </p>
            {name ? <p className="text-xs text-ink-muted">{name}</p> : null}
          </div>
          <Badge variant={emailVerified ? "trust" : "saffron"}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {emailVerified ? "Email Verified" : "Verification Pending"}
          </Badge>
        </div>
      </Card>

      {/* Active Authentication Methods */}
      <Card>
        <div className="mb-4">
          <CardTitle>Active Authentication Methods</CardTitle>
          <CardDescription>
            Vidhividhan secures your account via Better Auth with HTTP-only encrypted session
            cookies.
          </CardDescription>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-sand-border bg-canvas/60 p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  <KeyRound className="h-4 w-4 text-saffron" />
                  Google OAuth
                </span>
                <Badge variant={hasGoogle ? "trust" : "neutral"}>
                  {hasGoogle ? "Connected" : "Available"}
                </Badge>
              </div>
              <p className="text-xs text-ink-muted">
                Sign in seamlessly with your verified Google account without managing a separate
                password.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-sand-border bg-canvas/60 p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  <Mail className="h-4 w-4 text-saffron" />
                  Email OTP
                </span>
                <Badge variant="trust">Active</Badge>
              </div>
              <p className="text-xs text-ink-muted">
                Receive a one-time 6-digit passwordless code at your registered email (valid for 5
                minutes).
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-sand-border bg-canvas/60 p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  <Lock className="h-4 w-4 text-saffron" />
                  Email &amp; Password
                </span>
                <Badge variant="trust">Active</Badge>
              </div>
              <p className="text-xs text-ink-muted">
                Standard email and strong password (8+ characters) protected with salted hashing and
                Email OTP password reset.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Mobile OTP Login (MSG91) — Coming Soon */}
      <Card className="border-dashed border-saffron/45 bg-saffron-soft/35">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-saffron border border-saffron/20">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">Mobile OTP Login (MSG91)</CardTitle>
                <Badge variant="saffron">Coming Soon</Badge>
              </div>
              <CardDescription className="max-w-2xl">
                Passwordless Indian mobile number sign-in via MSG91 SMS OTP is engineered and
                awaiting DLT sender template activation. Until activation, please continue signing
                in with Google OAuth, Email OTP, or your Email &amp; Password.
              </CardDescription>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
