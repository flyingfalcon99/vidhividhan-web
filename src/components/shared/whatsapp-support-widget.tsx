"use client";

import * as React from "react";
import { ChevronRight, MessageCircle } from "lucide-react";

const WHATSAPP_NUMBER = "919899029908";
const SCROLL_REVEAL_PX = 300;

/**
 * Faithful port of active Legacy WP Snippet #42 ("Vidhividhan – Global WhatsApp Support"):
 * - Hidden until scrollY > 300px; auto-collapses when scrolled above 300px.
 * - Starts collapsed; expands on click to reveal "Need Help?" link & collapse chevron.
 * - Prefills clean UTM-free canonical URL + stripped document title.
 */
export function WhatsAppSupportWidget() {
  const [visible, setVisible] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    function onScroll() {
      const show = window.scrollY > SCROLL_REVEAL_PX;
      setVisible(show);
      if (!show) setExpanded(false);
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setExpanded(false);
    }

    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  if (!visible) return null;

  function buildWhatsAppHref(): string {
    if (typeof window === "undefined") {
      return `https://wa.me/${WHATSAPP_NUMBER}`;
    }
    const cleanTitle = document.title.replace(/\s*[|–-]\s*Vidhividhan\s*$/i, "").trim() || "Home";
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    const text = `Namaste Vidhividhan,\n\nI need some assistance regarding:\n\nPage: ${cleanTitle}\nLink: ${cleanUrl}\n\nPlease help me with my query.`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  return (
    <div
      ref={containerRef}
      className="fixed right-0 top-[62%] z-40 flex items-center sm:top-[65%]"
      aria-label="WhatsApp Support"
    >
      {expanded ? (
        <div className="flex items-center gap-1 rounded-l-full bg-[#168c50] py-2 pl-3.5 pr-2 text-white shadow-lg">
          <a
            href={buildWhatsAppHref()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setExpanded(false)}
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-white hover:underline"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>Need Help?</span>
          </a>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Collapse WhatsApp support"
            className="ml-1 rounded-full p-1 text-white/90 hover:bg-white/15 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label="Open WhatsApp support"
          className="flex h-11 w-11 items-center justify-center rounded-l-full bg-[#168c50] text-white shadow-lg transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
