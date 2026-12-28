import type { Metadata } from "next";
import { SimplePageHero } from "@/components/SimplePageHero";
import { LegalSections } from "@/components/site/legal-sections";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { LEGAL, META, SHIPPING } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/shipping-returns", ...META.shipping[locale] });
}

export default async function ShippingReturnsPage() {
  const locale = await getLocale();
  return (
    <div>
      <SimplePageHero eyebrow={SHIPPING[locale].eyebrow} title={META.shipping[locale].title} />
      <LegalSections sections={SHIPPING[locale].sections} contactLabel={LEGAL[locale].contact} />
    </div>
  );
}
