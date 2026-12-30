import { cn } from "@/lib/utils";
import type { CatalogFaqItem } from "@/modules/catalog/catalog.types";

export interface PdpFaqProps {
  faqs: CatalogFaqItem[];
  heading?: string;
  subheading?: string;
  className?: string;
}

export function PdpFaq({
  faqs,
  heading = "Frequently Asked Questions",
  subheading,
  className,
}: PdpFaqProps) {
  if (faqs.length === 0) {
    return null;
  }

  return (
    <section aria-label={heading} className={cn("space-y-6", className)}>
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-saffron">
          Ritual &amp; Booking Guidance
        </p>
        <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {heading}
        </h2>
        {subheading ? <p className="mt-2 text-sm text-ink-muted">{subheading}</p> : null}
      </div>

      <div className="space-y-3.5">
        {faqs.map((faq) => (
          <details
            key={faq.question}
            className="group rounded-xl border border-sand-border bg-surface p-5 open:border-saffron/40"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
              <span>{faq.question}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-lg font-bold text-saffron transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
