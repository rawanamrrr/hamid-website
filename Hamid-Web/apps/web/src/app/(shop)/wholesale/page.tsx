import type { Metadata } from "next";
import Link from "@/components/link";
import { SimplePageHero } from "@/components/SimplePageHero";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { META, WHOLESALE } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/wholesale", ...META.wholesale[locale] });
}

export default async function WholesalePage() {
  const t = WHOLESALE[await getLocale()];
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <section className="py-12 md:py-16 px-5 md:px-16 max-w-3xl mx-auto space-y-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {t.perks.map(({ icon, title, desc }) => (
            <div key={title} className="text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#57392D] flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-white text-xl" aria-hidden="true">{icon}</span>
              </div>
              <h2 className="font-[family-name:var(--font-plus-jakarta)] font-semibold text-black">{title}</h2>
              <p className="text-sm text-[#4A3026]">{desc}</p>
            </div>
          ))}
        </div>
        <div className="text-center">
          <Link href="/contact" className="inline-block rounded-full bg-[#57392D] px-8 py-3.5 text-sm font-semibold text-white hover:bg-[#412B22] transition-colors">
            {t.cta}
          </Link>
        </div>
      </section>
    </div>
  );
}
