import type { Metadata } from "next";
import { SimplePageHero } from "@/components/SimplePageHero";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { META, SOURCING } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/sourcing", ...META.sourcing[locale] });
}

export default async function SourcingPage() {
  const t = SOURCING[await getLocale()];
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <section className="py-12 md:py-16 px-5 md:px-16 max-w-3xl mx-auto space-y-6 text-[#4A3026] leading-relaxed">
        <p>{t.intro}</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {t.origins.map(({ name, note }) => (
            <div key={name} className="rounded-2xl border border-[#57392D]/15 bg-white/50 p-6">
              <h2 className="font-[family-name:var(--font-plus-jakarta)] text-lg font-semibold text-black">{name}</h2>
              <p className="mt-2 text-sm">{note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
