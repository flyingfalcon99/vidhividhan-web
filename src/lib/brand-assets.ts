const DEFAULT_MEDIA_BASE_URL = "https://pub-e80f62baf29a4042ae7ade4bc942244f.r2.dev";

function getMediaBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL || process.env.R2_PUBLIC_URL || DEFAULT_MEDIA_BASE_URL;
  return configured.replace(/\/$/, "");
}

export const BRAND_NAME = "Vidhividhan";
export const BRAND_TAGLINE = "Your Faith. Our Responsibility.";

export function getBrandAssetUrl(key: string): string {
  return `${getMediaBaseUrl()}/${key.replace(/^\/+/, "")}`;
}

export const BRAND_ASSETS = {
  get loginBackdrop() {
    return getBrandAssetUrl("brand/login-backdrop.jpg");
  },
  get myVidhividhanBanner() {
    return getBrandAssetUrl("brand/my-vidhividhan-banner.jpg");
  },
  get diyaMarigoldAccent() {
    return getBrandAssetUrl("brand/diya-marigold-accent.jpg");
  },
  get prasadamGiftAccent() {
    return getBrandAssetUrl("brand/prasadam-gift-accent.jpg");
  },
} as const;

export const PAGE_HERO_IMAGES = {
  get home() {
    return BRAND_ASSETS.myVidhividhanBanner;
  },
  get pujas() {
    return getBrandAssetUrl("media/catalog/satyanarayan-katha-puja.webp");
  },
  get astrology() {
    return getBrandAssetUrl("media/catalog/comprehensive-janam-kundli-d1-d9-d10-report.webp");
  },
  get consultations() {
    return getBrandAssetUrl("media/catalog/navagraha-shanti-homam.webp");
  },
  get shop() {
    return getBrandAssetUrl("media/catalog/complete-vedic-havan-samagri-kit.webp");
  },
  get tirthYatra() {
    return BRAND_ASSETS.loginBackdrop;
  },
  get temples() {
    return BRAND_ASSETS.myVidhividhanBanner;
  },
  get blog() {
    return BRAND_ASSETS.diyaMarigoldAccent;
  },
  get festivals() {
    return getBrandAssetUrl(
      "media/catalog/diwali-special-shree-mahalakshmi-dhanvarsha-anushthan.webp"
    );
  },
  get search() {
    return BRAND_ASSETS.prasadamGiftAccent;
  },
} as const;
