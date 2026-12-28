import type { Metadata } from "next";
import { SimplePageHero } from "@/components/SimplePageHero";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { META, BREWING } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/brewing-guides", ...META.brewing[locale] });
}

export default async function BrewingGuidesPage() {
  const t = BREWING[await getLocale()];
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <section className="py-12 md:py-16 px-5 md:px-16 max-w-3xl mx-auto space-y-10">
        {t.guides.map(({ method, ratio, steps }) => (
          <div key={method}>
            <h2 className="font-[family-name:var(--font-plus-jakarta)] text-2xl font-semibold text-black">{method}</h2>
            <p className="mt-1 text-sm font-semibold text-[#57392D]">{ratio}</p>
            <ol className="mt-4 space-y-2 text-[#4A3026] leading-relaxed list-decimal ps-5">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
