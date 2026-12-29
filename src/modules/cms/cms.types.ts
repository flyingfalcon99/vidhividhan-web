export interface HeroBlockData {
  type: "hero";
  eyebrow: string;
  heading: string;
  subheading: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  highlights: string[];
}

export interface CategoryCardItem {
  slug: string;
  title: string;
  subtitle: string;
  tag: string;
  href: string;
}

export interface CategoryGridBlockData {
  type: "categoryGrid";
  eyebrow: string;
  heading: string;
  subheading: string;
  items: CategoryCardItem[];
}

export interface TrustBarBlockData {
  type: "trustBar";
  items: Array<{
    title: string;
    description: string;
  }>;
}

export interface FaqBlockData {
  type: "faq";
  heading: string;
  items: Array<{
    question: string;
    answer: string;
  }>;
}

export type MarketingBlock =
  HeroBlockData | CategoryGridBlockData | TrustBarBlockData | FaqBlockData;

export interface CmsPageContent {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  blocks: MarketingBlock[];
}
