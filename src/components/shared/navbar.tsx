import Link from "next/link";
import { cookies } from "next/headers";
import { Search, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CartButton } from "@/components/cart/cart-button";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CurrencySwitcher } from "@/components/shared/currency-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { getServerSession } from "@/modules/auth/rbac";

const NAV_LINKS = [
  { href: "/pujas", label: "Pooja Services" },
  { href: "/astrology", label: "Astrology" },
  { href: "/shop", label: "Samagri Shop" },
  { href: "/tirth-yatra", label: "Tirth Yatra" },
  { href: "/temples", label: "Temples" },
  { href: "/blog", label: "Gyan Ganga" },
] as const;

export async function Navbar() {
  const cookieStore = await cookies();
  const currency = cookieStore.get("vv_currency")?.value === "USD" ? "USD" : "INR";
  const session = await getServerSession();

  return (
    <header className="sticky top-0 z-40 border-b border-sand-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center">
          <BrandLogo layout="horizontal" tone="dark" />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-sm font-medium text-ink-muted md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap transition-colors hover:text-saffron"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-sand-border bg-sand/60 px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-saffron/40 hover:bg-saffron-soft/60 hover:text-saffron"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <CurrencySwitcher currentCurrency={currency} className="hidden sm:inline-flex" />

          <ThemeToggle />

          <CartButton />

          {session ? (
            <Link href="/account" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">My Vidhividhan</span>
            </Link>
          ) : (
            <Link href="/login" className={buttonVariants({ variant: "primary", size: "sm" })}>
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Compact mobile secondary navigation */}
      <nav
        aria-label="Mobile navigation"
        className="border-t border-sand-border/80 bg-canvas/90 md:hidden"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 text-xs font-semibold text-ink-muted">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-full border border-sand-border bg-surface px-3 py-1.5 transition-colors hover:border-saffron/40 hover:text-saffron"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/search"
            className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-saffron/30 bg-saffron-soft px-3 py-1.5 text-saffron transition-colors hover:bg-saffron-soft/80"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
