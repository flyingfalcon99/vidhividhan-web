import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-sand-border bg-ink text-slate-300">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-serif text-xl font-bold text-white">Vidhividhan</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Authentic online Vedic pujas, homams, astrology consultations, Vastu guidance, and
            sacred pooja essentials — operated by Evexta Innovations Pvt. Ltd.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Services</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/pujas" className="hover:text-white transition-colors">
                Online &amp; Temple Poojas
              </Link>
            </li>
            <li>
              <Link
                href="/consultations?goal=astrology"
                className="hover:text-white transition-colors"
              >
                Astrology &amp; Kundali
              </Link>
            </li>
            <li>
              <Link href="/consultations?goal=vastu" className="hover:text-white transition-colors">
                Vastu Consultations
              </Link>
            </li>
            <li>
              <Link href="/shop" className="hover:text-white transition-colors">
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
              <Link href="/login" className="hover:text-white transition-colors">
                Devotee Sign In
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-white transition-colors">
                My Bookings &amp; Orders
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white transition-colors">
                Admin Operations Portal
              </Link>
            </li>
            <li>
              <a href="/tracker.html" className="hover:text-white transition-colors">
                Live Milestone Tracker
              </a>
            </li>
            <li>
              <a href="/charter.html" className="hover:text-white transition-colors">
                Project Charter &amp; Architecture
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Vidhividhan. All rights reserved. Built on Next.js, Tailwind
        &amp; PostgreSQL.
      </div>
    </footer>
  );
}
