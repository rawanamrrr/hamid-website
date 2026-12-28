import type { MetadataRoute } from "next";
import { SUPPORTED_LOCALES } from "@hamid/core";
import { siteUrl } from "@/lib/site";

// Rendered per request so the sitemap URL uses the server's AUTH_URL, not the build machine's.
export const dynamic = "force-dynamic";

const PRIVATE_SEGMENTS = ["/admin", "/account", "/cart", "/checkout", "/order"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Every page now lives behind a visible /en or /ar prefix (see
      // proxy.ts), so each private route must be disallowed under both
      // locale prefixes — a bare "/admin" rule no longer matches "/en/admin".
      disallow: [
        "/api",
        ...SUPPORTED_LOCALES.flatMap((locale) => PRIVATE_SEGMENTS.map((segment) => `/${locale}${segment}`)),
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
