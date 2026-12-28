import type { Metadata } from "next";
import { SimplePageHero } from "@/components/SimplePageHero";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { META, FAQ } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/faq", ...META.faq[locale] });
}

export default async function FaqPage() {
  const locale = await getLocale();
  const t = FAQ[locale];
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={META.faq[locale].title} />
      <section className="py-12 md:py-16 px-5 md:px-16 max-w-3xl mx-auto">
        <div className="divide-y divide-[#57392D]/15">
          {t.items.map(({ q, a }) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-[family-name:var(--font-plus-jakarta)] font-semibold text-black [&::-webkit-details-marker]:hidden">
                {q}
                <span className="material-symbols-outlined text-[#57392D] transition-transform group-open:rotate-180" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <p className="mt-3 text-[#4A3026] leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
