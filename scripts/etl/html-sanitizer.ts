/**
 * Sanitizes legacy WordPress / Elementor / WoodMart / WPBakery HTML into clean Markdown-friendly text.
 * Strips broken shortcodes (`[vc_row]`, `[woodmart_*]`, `[elementor-template]`) and unsafe tags.
 */
export function stripWordPressShortcodesAndHtml(raw: string): string {
  if (!raw) return "";

  let out = raw;

  // Remove script and style blocks entirely
  out = out.replace(/<script[\s\S]*?<\/script>/gi, " ");
  out = out.replace(/<style[\s\S]*?<\/style>/gi, " ");

  // Remove WordPress / WPBakery / WoodMart / Elementor shortcodes
  out = out.replace(/\[\/?(?:vc_[a-z0-9_]+|woodmart_[a-z0-9_]+|elementor-template|vv_[a-z0-9_]+|contact-form-7|rev_slider|caption|gallery|embed)[^\]]*\]/gi, " ");

  // Convert structural headings and paragraphs into clean Markdown breaks
  out = out.replace(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi, "\n\n## $2\n\n");
  out = out.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1");
  out = out.replace(/<\/(?:p|div|section|article|tr|blockquote|ul|ol)>/gi, "\n\n");
  out = out.replace(/<br\s*\/?>/gi, "\n");

  // Strip all remaining HTML tags
  out = out.replace(/<[^>]+>/g, "");

  // Decode common HTML entities
  out = out
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'")
    .replace(/&#8211;|&ndash;/gi, "–")
    .replace(/&#8212;|&mdash;/gi, "—")
    .replace(/&#8217;|&rsquo;/gi, "’")
    .replace(/&#8220;|&ldquo;/gi, "“")
    .replace(/&#8221;|&rdquo;/gi, "”");

  // Collapse excess whitespace while preserving paragraph breaks
  out = out
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return out;
}

export function slugifySafe(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
