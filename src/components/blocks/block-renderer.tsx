import type { MarketingBlock } from "@/modules/cms/cms.types";
import { HeroBlock } from "./hero-block";
import { TrustBarBlock } from "./trust-bar-block";
import { CategoryGridBlock } from "./category-grid-block";
import { FaqBlock } from "./faq-block";

/**
 * Day-1 Guardrail #3 (JSON-Driven Marketing Block Renderer):
 * Maps structured block JSON 1-to-1 to React Server Components.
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
          default:
            return null;
        }
      })}
    </>
  );
}
