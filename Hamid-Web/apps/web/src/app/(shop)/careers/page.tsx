import type { Metadata } from "next";
import Link from "@/components/link";
import { SimplePageHero } from "@/components/SimplePageHero";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { META, CAREERS } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/careers", ...META.careers[locale] });
}

export default async function CareersPage() {
  const t = CAREERS[await getLocale()];
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <section className="py-12 md:py-16 px-5 md:px-16 max-w-3xl mx-auto">
        <div className="space-y-4">
          {t.roles.map((role) => (
            <div key={role} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#57392D]/15 bg-white/50 p-6">
              <div>
                <h2 className="font-[family-name:var(--font-plus-jakarta)] text-lg font-semibold text-black">{role}</h2>
                <p className="text-sm text-[#6F5D4E]">{t.meta}</p>
              </div>
              <Link href="/contact" className="rounded-full bg-[#57392D] px-6 py-3 text-xs font-semibold text-white hover:bg-[#412B22] transition-colors">
                {t.apply}
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-[#4A3026]">
          {t.other}{" "}
          <Link href="/contact" className="font-semibold text-[#57392D] underline">
            {t.contact}
          </Link>
        </p>
      </section>
    </div>
  );
}
