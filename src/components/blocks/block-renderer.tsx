import type { MarketingBlock } from "@/modules/cms/cms.types";
import { CategoryGridBlock } from "./category-grid-block";
import { CountdownBannerBlock } from "./countdown-banner-block";
import { FaqBlock } from "./faq-block";
import { HeroBlock } from "./hero-block";
import { TrustBarBlock } from "./trust-bar-block";

/**
 * Day-1 Guardrail #3 (JSON-Driven Marketing Block Renderer):
 * Maps structured block JSON 1-to-1 to React components.
 * When upgrading to Payload CMS 3.0 (Option E), Payload's Visual Block Builder
 * outputs this exact union structure without rewriting any block UI.
 */
export function BlockRenderer({ blocks }: { blocks: MarketingBlock[] }) {
  return (
    <>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "hero":
            return <HeroBlock key={`hero-${idx}`} data={block} />;
          case "trustBar":
            return <TrustBarBlock key={`trust-${idx}`} data={block} />;
          case "categoryGrid":
            return <CategoryGridBlock key={`cat-${idx}`} data={block} />;
          case "faq":
            return <FaqBlock key={`faq-${idx}`} data={block} />;
          case "countdownBanner":
            return <CountdownBannerBlock key={`countdown-${idx}`} data={block} />;
          case "testimonialStrip":
            return (
              <section key={`testimonials-${idx}`} className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                <h2 className="text-center font-serif text-2xl font-bold text-ink sm:text-3xl">
                  {block.heading}
                </h2>
                <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {block.items.map((item, tIdx) => (
                    <blockquote
                      key={`${item.author}-${tIdx}`}
                      className="rounded-2xl border border-sand-border bg-surface p-6 shadow-xs"
                    >
                      <p className="text-sm leading-relaxed text-ink">&ldquo;{item.quote}&rdquo;</p>
                      <footer className="mt-4 border-t border-sand-border pt-3 text-xs text-ink-muted">
                        <strong className="text-ink">{item.author}</strong> · {item.location}
                        <span className="block text-saffron">{item.ritual}</span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </section>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
