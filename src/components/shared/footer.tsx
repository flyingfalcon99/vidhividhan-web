import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";

export function Footer() {
  return (
    <footer className="border-t border-sand-border bg-[#3b150d] text-amber-100/80">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <BrandLogo tone="light" />
          <p className="mt-3 text-sm leading-relaxed text-amber-100/70">
            Authentic online Vedic pujas, homams, astrology consultations, Vastu guidance, and
            sacred pooja essentials — operated by Evexta Innovations Pvt. Ltd.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Services</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/pujas" className="transition-colors hover:text-white">
                Online &amp; Temple Poojas
              </Link>
            </li>
            <li>
              <Link
                href="/consultations?goal=astrology"
                className="transition-colors hover:text-white"
              >
                Astrology &amp; Kundali
              </Link>
            </li>
            <li>
              <Link href="/consultations?goal=vastu" className="transition-colors hover:text-white">
                Vastu Consultations
              </Link>
            </li>
            <li>
              <Link href="/shop" className="transition-colors hover:text-white">
                Pooja Samagri Shop
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Account &amp; Ops
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/login" className="transition-colors hover:text-white">
                Devotee Sign In
              </Link>
            </li>
            <li>
              <Link href="/account" className="transition-colors hover:text-white">
                My Vidhividhan Dashboard
              </Link>
            </li>
            <li>
              <Link href="/admin" className="transition-colors hover:text-white">
                Admin Operations Portal
              </Link>
            </li>
            <li>
              <a href="/tracker.html" className="transition-colors hover:text-white">
                Live Milestone Tracker
              </a>
            </li>
            <li>
              <a href="/charter.html" className="transition-colors hover:text-white">
                Project Charter &amp; Architecture
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-amber-100/60">
        © {new Date().getFullYear()} Vidhividhan · Your Faith. Our Responsibility. All rights
        reserved.
      </div>
    </footer>
  );
}
