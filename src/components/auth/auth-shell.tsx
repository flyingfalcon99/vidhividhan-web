import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import { BrandLogo } from "@/components/shared/brand-logo";

interface AuthShellProps {
  activeTab: "login" | "register";
  heading: string;
  subheading: string;
  children: React.ReactNode;
}

export function AuthShell({ activeTab, heading, subheading, children }: AuthShellProps) {
  return (
    <section
      className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-canvas px-4 py-12 sm:px-6 lg:py-16"
      style={{
        backgroundImage: `url(${BRAND_ASSETS.loginBackdrop})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Soft warm ivory radial veil keeps the center card crisp while letting the Varanasi ghats & brass Kalash glow on the sides */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 56% 78% at 50% 50%, rgba(253,248,240,0.92) 0%, rgba(253,248,240,0.72) 55%, rgba(253,248,240,0.22) 100%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[440px]">
        <div className="mb-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-sand-border/90 bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-ink-muted shadow-xs backdrop-blur transition-colors hover:border-saffron/40 hover:text-saffron"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Vidhividhan
          </Link>
        </div>

        <div className="rounded-2xl border border-sand-border/90 bg-surface/95 p-7 shadow-xl shadow-[#4a1c12]/10 backdrop-blur-md sm:p-8">
          <BrandLogo layout="stacked" />

          <div className="mt-5 text-center">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-ink">{heading}</h1>
            <p className="mt-1 text-sm text-ink-muted">{subheading}</p>
          </div>

          {/* Sacred Om divider rule */}
          <div className="my-5 flex items-center gap-3 text-saffron/70" aria-hidden="true">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-sand-border to-sand-border" />
            <span className="font-serif text-base leading-none text-saffron">ॐ</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-sand-border to-sand-border" />
          </div>

          {/* Login | Create Account pill switcher */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-sand-border bg-sand/75 p-1"
          >
            <Link
              href="/login"
              role="tab"
              aria-selected={activeTab === "login"}
              className={`rounded-lg py-2 text-center text-xs font-semibold transition-all ${
                activeTab === "login"
                  ? "bg-saffron text-white shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Login
            </Link>
            <Link
              href="/register"
              role="tab"
              aria-selected={activeTab === "register"}
              className={`rounded-lg py-2 text-center text-xs font-semibold transition-all ${
                activeTab === "register"
                  ? "bg-saffron text-white shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Create Account
            </Link>
          </div>

          {children}

          <div className="mt-6 border-t border-sand-border/80 pt-4 text-center text-[11px] leading-relaxed text-ink-muted">
            By continuing, you agree to Vidhividhan&apos;s Privacy &amp; Consent standards. Need
            help?{" "}
            <Link href="/search" className="font-semibold text-saffron hover:underline">
              Explore Services
            </Link>{" "}
            or reach our support team.
          </div>
        </div>
      </div>
    </section>
  );
}
