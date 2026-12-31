import type { JsonLdObject } from "@/modules/seo/seo.types";

export function JsonLdScript({ data }: { data: JsonLdObject | Array<JsonLdObject | null> | null }) {
  if (!data) return null;
  const items = Array.isArray(data) ? data.filter((x): x is JsonLdObject => Boolean(x)) : [data];
  if (items.length === 0) return null;

  return (
    <>
      {items.map((entry, idx) => (
        <script
          key={`${entry["@type"]}-${idx}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(entry).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  );
}
