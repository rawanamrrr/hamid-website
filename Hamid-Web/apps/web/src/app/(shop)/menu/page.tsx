import type { Metadata } from "next";
import { getMenuSections, getMenuHeroImages } from "@/lib/menu/queries";
import { getDict, getLocale } from "@/lib/i18n";
import MenuPageClient from "./MenuPageClient";
import { LoadErrorBand } from "@/components/LoadErrorBand";
import { withDbTimeout } from "@/lib/db-timeout";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/menu", ...META.menu[locale] });
}

// Note: this route reads the locale cookie (via getLocale), which forces
// dynamic (per-request) rendering — an ISR `revalidate` export here would be
// a no-op, so it's intentionally omitted. See docs/SETUP.md caching notes.

export default async function MenuPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDict()]);
  const [sections, heroImages] = await Promise.all([
    withDbTimeout(getMenuSections(locale)).catch(() => null),
    withDbTimeout(getMenuHeroImages()).catch(() => []),
  ]);
  if (sections === null) {
    return <LoadErrorBand message={dict.common.loadError} retryLabel={dict.common.retry} href="/menu" />;
  }
  return <MenuPageClient sections={sections} heroImages={heroImages} dict={dict.menuPage} locale={locale} />;
}
