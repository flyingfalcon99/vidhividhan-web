import Link from "next/link";
import { cookies } from "next/headers";
import { Flame, Globe, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getServerSession } from "@/modules/auth/rbac";

export async function Navbar() {
  const cookieStore = await cookies();
  const currency = cookieStore.get("vv_currency")?.value === "USD" ? "USD" : "INR";
  const session = await getServerSession();

  return (
    <header className="sticky top-0 z-40 border-b border-sand-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron text-white shadow-xs">
            <Flame className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight text-ink">
              Vidhividhan
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-saffron">
              Vedic Rituals &amp; Guidance
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-ink-muted md:flex">
          <Link
            href="/#offerings"
            className="whitespace-nowrap hover:text-saffron transition-colors"
          >
            Online Poojas
          </Link>
          <Link
            href="/#offerings"
            className="whitespace-nowrap hover:text-saffron transition-colors"
          >
            Astrology &amp; Vastu
          </Link>
          <Link
            href="/#offerings"
            className="whitespace-nowrap hover:text-saffron transition-colors"
          >
            Samagri Shop
          </Link>
          <Link
            href="/api/health"
            className="whitespace-nowrap hover:text-saffron transition-colors"
          >
            System Health
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Badge
            variant="neutral"
            className="hidden sm:inline-flex"
            title="Auto-detected via edge Geo-IP"
          >
            <Globe className="h-3.5 w-3.5 text-saffron" />
            {currency}
          </Badge>

          {session ? (
            <Link href="/account" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <User className="h-4 w-4" />
              {session.user.name?.split(" ")[0] || "Account"}
            </Link>
          ) : (
            <Link href="/login" className={buttonVariants({ variant: "primary", size: "sm" })}>
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
