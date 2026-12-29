import type { FaqBlockData } from "@/modules/cms/cms.types";

export function FaqBlock({ data }: { data: FaqBlockData }) {
  return (
    <section className="border-t border-sand-border bg-sand/50">
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="text-center font-serif text-3xl font-bold text-ink">{data.heading}</h2>
        <div className="mt-8 space-y-4">
          {data.items.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-xl border border-sand-border bg-surface p-5 open:border-saffron/40"
            >
              <summary className="cursor-pointer list-none font-semibold text-ink flex items-center justify-between gap-4">
                <span>{faq.question}</span>
                <span className="text-saffron text-lg font-bold transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
