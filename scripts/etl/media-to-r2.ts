/**
 * Original-Only Media Filter (Phase 5 F15 Audit):
 * Legacy WP uploads contain ~3,040 physical files, of which ~2,750 are redundant auto-generated
 * WordPress/WooCommerce thumbnails (`-150x150`, `-300x300`, `-1024x683`, `-scaled`, `-e123456`).
 * Only the ~290 true original attachments should be converted via Sharp -> WebP and uploaded to R2.
 */
const WP_THUMBNAIL_PATTERN = /-(?:\d{2,4}x\d{2,4}|scaled|rotated|e\d{10,13})(?=\.[a-z0-9]+$)/i;
const DUMMY_TEST_PATTERN = /(?:woocommerce-placeholder|dummy|sample-test|elementor-placeholder)/i;

export function isWpThumbnailFilename(filePath: string): boolean {
  return WP_THUMBNAIL_PATTERN.test(filePath);
}

export function isDummyOrPlaceholderAsset(filePath: string): boolean {
  return DUMMY_TEST_PATTERN.test(filePath);
}

export interface MediaAuditSummary {
  totalAttachmentsInDb: number;
  originalAssetsSelected: string[];
  skippedThumbnailsOrDummy: number;
}

export function auditOriginalAttachments(attachedFiles: string[]): MediaAuditSummary {
  const seen = new Set<string>();
  const originalAssetsSelected: string[] = [];
  let skippedThumbnailsOrDummy = 0;

  for (const raw of attachedFiles) {
    const normalized = raw.trim().replace(/^\/+/, "");
    if (!normalized) continue;
    if (isWpThumbnailFilename(normalized) || isDummyOrPlaceholderAsset(normalized)) {
      skippedThumbnailsOrDummy++;
      continue;
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      originalAssetsSelected.push(normalized);
    }
  }

  return {
    totalAttachmentsInDb: attachedFiles.length,
    originalAssetsSelected,
    skippedThumbnailsOrDummy,
  };
}
