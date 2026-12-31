import type { MetadataRoute } from "next";
import { getSiteOrigin } from "@/modules/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/account", "/api", "/cart", "/checkout", "/booking", "/bookings"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
