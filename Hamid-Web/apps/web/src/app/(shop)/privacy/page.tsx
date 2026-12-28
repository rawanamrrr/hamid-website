import type { Metadata } from "next";
import { SimplePageHero } from "@/components/SimplePageHero";
import { LegalSections } from "@/components/site/legal-sections";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { LEGAL, LEGAL_UPDATED, META, PRIVACY } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/privacy", ...META.privacy[locale] });
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const t = LEGAL[locale];
  const date = new Date(LEGAL_UPDATED).toLocaleDateString(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { year: "numeric", month: "long", day: "numeric" });
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={META.privacy[locale].title} />
      <LegalSections sections={PRIVACY[locale]} updated={`${t.updated} ${date}`} contactLabel={t.contact} />
    </div>
  );
}
