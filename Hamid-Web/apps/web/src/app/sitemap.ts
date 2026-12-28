import type { MetadataRoute } from "next";
import { SUPPORTED_LOCALES } from "@hamid/core";
import { getStoreProducts } from "@/lib/store/queries";
import { siteUrl } from "@/lib/site";

// Rendered per request so the URLs use the server's AUTH_URL, not the build machine's.
export const dynamic = "force-dynamic";

const STATIC_ROUTES = [
  "",
  "/about",
  "/branches",
  "/coffee",
  "/menu",
  "/store",
  "/faq",
  "/contact",
  "/shipping-returns",
  "/privacy",
  "/terms",
  "/careers",
  "/sourcing",
  "/brewing-guides",
  "/wholesale",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getStoreProducts("en").catch(() => []);
  const entry = (path: string, priority: number) =>
    SUPPORTED_LOCALES.map((locale) => ({
      url: `${base}/${locale}${path}`,
      changeFrequency: path === "" ? ("daily" as const) : ("weekly" as const),
      priority,
      alternates: { languages: Object.fromEntries(SUPPORTED_LOCALES.map((l) => [l, `${base}/${l}${path}`])) },
    }));
  return [...STATIC_ROUTES.flatMap((p) => entry(p, p === "" ? 1 : 0.7)), ...products.flatMap((p) => entry(`/store/${p.slug}`, 0.5))];
}
