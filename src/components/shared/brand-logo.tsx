import Image from "next/image";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand-assets";

interface BrandLogoProps {
  /** Compact horizontal lockup for Navbar/Footer vs stacked centered lockup for Login */
  layout?: "horizontal" | "stacked";
  /** Light text for dark maroon backgrounds (Footer) */
  tone?: "dark" | "light";
  showTagline?: boolean;
}

/**
 * Shared Vidhividhan official brand mark + wordmark lockup.
 * Uses the extracted lossless transparent official Vidhividhan assets from /public/brand/.
 */
export function BrandLogo({
  layout = "horizontal",
  tone = "dark",
  showTagline = true,
}: BrandLogoProps) {
  if (layout === "stacked") {
    return (
      <div className="flex flex-col items-center text-center">
        <Image
          src="/brand/vv-logo-full.png"
          alt={BRAND_NAME}
          width={240}
          height={40}
          className="h-10 w-auto object-contain"
          priority
        />
        {showTagline ? (
          <span
            className={`mt-1.5 text-xs font-semibold tracking-wide ${
              tone === "light" ? "text-amber-300/90" : "text-ink-muted"
            }`}
          >
            {BRAND_TAGLINE}
          </span>
        ) : null}
      </div>
    );
  }

  if (tone === "light") {
    return (
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1 ring-1 ring-amber-300/25">
          <Image
            src="/brand/vv-logo-sq.png"
            alt={BRAND_NAME}
            width={36}
            height={36}
            className="h-8 w-8 object-contain"
          />
        </span>
        <div className="leading-tight">
          <span className="block font-serif text-xl font-bold tracking-tight text-white">
            {BRAND_NAME}
          </span>
          {showTagline ? (
            <span className="block text-[11px] font-medium tracking-wide text-amber-300/90">
              {BRAND_TAGLINE}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex shrink-0 flex-col justify-center dark:hidden">
        <Image
          src="/brand/vv-logo-full.png"
          alt={BRAND_NAME}
          width={192}
          height={32}
          className="h-7 w-auto object-contain sm:h-8"
          priority
        />
        {showTagline ? (
          <span className="mt-0.5 pl-9 text-[9.5px] font-semibold tracking-wider text-ink-muted sm:pl-10">
            {BRAND_TAGLINE}
          </span>
        ) : null}
      </div>

      <div className="hidden shrink-0 items-center gap-2.5 dark:flex">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1 ring-1 ring-amber-300/25">
          <Image
            src="/brand/vv-logo-sq.png"
            alt={BRAND_NAME}
            width={32}
            height={32}
            className="h-7 w-7 object-contain"
          />
        </span>
        <div className="leading-tight">
          <span className="block font-serif text-lg font-bold tracking-tight text-ink sm:text-xl">
            {BRAND_NAME}
          </span>
          {showTagline ? (
            <span className="block text-[10px] font-medium tracking-wide text-gold">
              {BRAND_TAGLINE}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );
}
