import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { catalogItem } from "@/db/schema/catalog";
import { blogPost, festivalCampaign } from "@/db/schema/cms";
import { getStorageProvider } from "@/lib/adapters/storage.adapter";

export const CATALOG_MEDIA_MAP: Record<string, { primary: string; gallery?: string[] }> = {
  "satyanarayan-katha-puja": { primary: "2025/10/satyanarayan-katha-pooja.jpg" },
  "mahalakshmi-dhanvarsha-anushthan": {
    primary: "2026/10/mahalakshmi-dhanavarsha-featured.jpg",
    gallery: [
      "2026/10/Goddess-Lakshmi-on-a-Golden-Lotus.png",
      "2026/10/Golden-Temple-Lakshmi-Puja-Ceremony.png",
    ],
  },
  "diwali-special-shree-mahalakshmi-dhanvarsha-anushthan": {
    primary: "2026/10/shree-mahalakshmi-dhanvarsha-anushthan-02.jpg",
    gallery: [
      "2026/10/Mahalakshmi-Dhanvarsha.jpg",
      "2026/10/Goddess-Lakshmi-on-a-Golden-Lotus.png",
    ],
  },
  "shani-dosh-nivaran-puja": { primary: "2025/11/shani-dosh-nivaran-pooja.jpg" },
  "maha-mrityunjaya-dhanvantari-puja": {
    primary: "2024/11/Mahamritunjay2.jpg",
    gallery: ["2024/11/Dhanvantari.jpg"],
  },
  "navagraha-shanti-homam": { primary: "2025/07/navagraha-shanti-pooja.jpg" },
  "janma-kundali-career-reading": { primary: "2025/11/lakshmi-yoga-pooja.jpg" },
  "vastu-shastra-home-office-audit": { primary: "2025/06/vaastu-shanti-pooja.jpg" },
  "griha-pravesh-samskara-purohit": { primary: "2025/10/namakaran-pooja.jpg" },
  "complete-vedic-havan-samagri-kit": { primary: "2025/07/dhanvantari-havan.jpg" },
  "energized-brass-shree-yantra": { primary: "2024/08/1_sun_yantra2.jpg" },
  "certified-5-mukhi-nepali-rudraksha-mala": { primary: "2025/07/kubera-pooja.jpg" },
  "handcrafted-pure-brass-pooja-thali-set": { primary: "2025/10/ganesh-pooja.jpg" },
  "comprehensive-janam-kundli-d1-d9-d10-report": { primary: "2025/11/mahapurush-yoga-pooja.jpg" },
  "career-vocation-d10-dashamsha-forecast": { primary: "2025/11/vipreet-raj-yoga-pooja.jpg" },
  "annual-varshaphal-solar-return-draft": { primary: "2024/05/surya-dev-puja.jpg" },
};

export const BLOG_MEDIA_MAP: Record<string, string> = {
  "significance-of-sankalp-and-gotra-in-vedic-pujas": "2026/10/pooja-featured.jpg",
  "understanding-d1-rashi-d9-navamsha-d10-dashamsha-charts": "2025/11/gajakesari-yoga-pooja.jpg",
  "diwali-shree-mahalakshmi-dhanvarsha-anushthan-guide":
    "2026/10/Golden-Temple-Lakshmi-Puja-Ceremony.png",
  "vidhividhan-ishdeva": "2024/09/Ishta-Devata.png",
  "shreem-mantra": "2025/07/lakshmi-pooja.jpg",
  "om-mantra": "2025/06/sudarshana-homam.jpg",
  "turmeric-milk-golden-milk-2": "2025/11/chandra-mangal-yoga-pooja.jpg",
  "amla-juice-elixir-a-potent-wellness-boost": "2025/07/ayushya-homam.jpg",
  "turmeric-milk-golden-milk": "2025/07/dhanvantari-puja.jpg",
  ashwagandha: "2025/07/ayushya-homam.jpg",
  ghee: "2025/07/dhanvantari-havan.jpg",
};

export const FESTIVAL_MEDIA_MAP: Record<string, string> = {
  "diwali-lakshmi-puja": "2026/10/vv-lp-mahalakshmi-bg.jpg",
};

async function optimizeAndUpload(
  extractedDir: string,
  wpRelativePath: string,
  r2Key: string,
  cache: Map<string, string>
): Promise<string | null> {
  if (cache.has(r2Key)) return cache.get(r2Key)!;

  const localFile = path.join(extractedDir, wpRelativePath.replace(/\//g, path.sep));
  if (!fs.existsSync(localFile)) {
    console.warn(`[WARN] Missing extracted file: ${localFile}`);
    return null;
  }

  const webpBuffer = await sharp(localFile)
    .rotate()
    .resize({ width: 1200, height: 900, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const storage = getStorageProvider();
  const uploaded = await storage.uploadBuffer({
    key: r2Key,
    body: webpBuffer,
    contentType: "image/webp",
    cacheControl: "public, max-age=31536000, immutable",
  });

  cache.set(r2Key, uploaded.publicUrl);
  console.log(
    `[R2] ${r2Key} (${(webpBuffer.length / 1024).toFixed(1)} KB WebP) -> ${uploaded.publicUrl}`
  );
  return uploaded.publicUrl;
}

async function main() {
  const extractedDir = process.argv[2];
  if (!extractedDir || !fs.existsSync(extractedDir)) {
    console.error("Usage: tsx --env-file=.env.local scripts/etl/migrate-real-media.ts <extractedDir>");
    process.exit(1);
  }

  const db = getDb();
  const uploadedCache = new Map<string, string>();
  let catalogUpdated = 0;
  let blogUpdated = 0;
  let festivalUpdated = 0;

  for (const [slug, spec] of Object.entries(CATALOG_MEDIA_MAP)) {
    const primaryUrl = await optimizeAndUpload(
      extractedDir,
      spec.primary,
      `media/catalog/${slug}.webp`,
      uploadedCache
    );
    if (!primaryUrl) continue;

    const galleryUrls: string[] = [];
    if (spec.gallery) {
      for (let i = 0; i < spec.gallery.length; i++) {
        const gUrl = await optimizeAndUpload(
          extractedDir,
          spec.gallery[i]!,
          `media/catalog/${slug}-${i + 1}.webp`,
          uploadedCache
        );
        if (gUrl) galleryUrls.push(gUrl);
      }
    }

    await db
      .update(catalogItem)
      .set({
        primaryImageUrl: primaryUrl,
        ...(galleryUrls.length > 0 ? { galleryUrls } : {}),
        updatedAt: new Date(),
      })
      .where(eq(catalogItem.slug, slug));
    catalogUpdated++;
  }

  for (const [slug, wpRel] of Object.entries(BLOG_MEDIA_MAP)) {
    const coverUrl = await optimizeAndUpload(
      extractedDir,
      wpRel,
      `media/blog/${slug}.webp`,
      uploadedCache
    );
    if (!coverUrl) continue;

    await db
      .update(blogPost)
      .set({ coverImageUrl: coverUrl, updatedAt: new Date() })
      .where(eq(blogPost.slug, slug));
    blogUpdated++;
  }

  for (const [slug, wpRel] of Object.entries(FESTIVAL_MEDIA_MAP)) {
    const heroUrl = await optimizeAndUpload(
      extractedDir,
      wpRel,
      `media/festivals/${slug}.webp`,
      uploadedCache
    );
    if (!heroUrl) continue;

    await db
      .update(festivalCampaign)
      .set({ heroImageUrl: heroUrl, updatedAt: new Date() })
      .where(eq(festivalCampaign.slug, slug));
    festivalUpdated++;
  }

  console.log(
    `\nMedia migration complete: ${catalogUpdated} catalog items, ${blogUpdated} blogs, ${festivalUpdated} festival campaigns updated with live R2 WebP photography.`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
