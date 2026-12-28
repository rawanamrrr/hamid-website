import type { Metadata } from "next";
import type { Locale } from "@hamid/core";

/** Public origin of the site (no trailing slash). AUTH_URL must be the real https domain in production. */
export function siteUrl(): string {
  return (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** True when the request is for the public https domain, not localhost or a LAN address over plain http. */
export function isPublicHttpsHost(host: string | null): boolean {
  const origin = siteUrl();
  return origin.startsWith("https://") && (host ?? "").replace(/^www\./, "") === new URL(origin).host.replace(/^www\./, "");
}

export const BRAND: Record<Locale, string> = { en: "Hamid Afandi", ar: "حميد أفندي" };

/** Title, description, canonical, hreflang, Open Graph and Twitter tags for one public page. */
export function buildMetadata({
  locale,
  path,
  title,
  description,
  image,
}: {
  locale: Locale;
  /** Unprefixed route, e.g. "/menu" ("" for the homepage). */
  path: string;
  title: string;
  description: string;
  image?: string;
}): Metadata {
  const fullTitle = title.includes(BRAND[locale]) ? title : `${title} | ${BRAND[locale]}`;
  const url = `/${locale}${path}`;
  const images = image ? [{ url: image, alt: title }] : [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: BRAND[locale] }];
  return {
    title: fullTitle,
    description,
    alternates: { canonical: url, languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": `/en${path}` } },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: BRAND[locale],
      locale: locale === "ar" ? "ar_EG" : "en_US",
      type: "website",
      images,
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: images.map((i) => i.url) },
  };
}
