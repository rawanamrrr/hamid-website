import type { Metadata } from "next";
import Link from "@/components/link";
import { SimplePageHero } from "@/components/SimplePageHero";
import { ContactForm } from "@/components/contact/contact-form";
import { SocialIconLinks } from "@/components/social-links";
import { ContactList } from "@/components/site/contact-list";
import { MAP_URL } from "@/lib/contact-info";
import { getDict, getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { CONTACT, META } from "@/lib/content/pages";
import { UI } from "@/lib/i18n/ui";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildMetadata({ locale, path: "/contact", ...META.contact[locale] });
}

export default async function ContactPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDict()]);
  const t = CONTACT[locale];
  const card = "flex items-center gap-4 rounded-2xl border border-[#57392D]/15 bg-white/50 p-5";
  return (
    <div>
      <SimplePageHero eyebrow={t.eyebrow} title={META.contact[locale].title} subtitle={t.subtitle} />
      <section className="mx-auto max-w-5xl px-5 py-12 md:px-16 md:py-16">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3 lg:order-2">
            <h2 className="mb-4 font-[family-name:var(--font-plus-jakarta)] text-xl font-bold text-black">{UI[locale].contact.heading}</h2>
            <ContactForm />
          </div>
          <div className="space-y-4 lg:col-span-2">
            <div className="rounded-2xl border border-[#57392D]/15 bg-white/50 px-5 py-3">
              <ContactList whatsappLabel={dict.footer.whatsapp} className="text-sm font-medium" linkClassName="text-black hover:text-[#57392D]" iconClassName="text-[#57392D]" />
            </div>
            <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className={`${card} transition-colors hover:border-[#57392D]`}>
              <span aria-hidden="true" className="material-symbols-outlined text-2xl text-[#57392D]">location_on</span>
              <span>
                <span className="block text-xs font-semibold text-[#6F5D4E]">{t.branch}</span>
                <span className="mt-1 block text-sm font-medium text-black">{t.address}</span>
              </span>
            </a>
            <div className={card}>
              <span aria-hidden="true" className="material-symbols-outlined text-2xl text-[#57392D]">schedule</span>
              <div>
                <p className="text-xs font-semibold text-[#6F5D4E]">{t.reply}</p>
                <p className="mt-1 text-sm font-medium text-black">{t.replyValue}</p>
              </div>
            </div>
            <div className="rounded-2xl border border-[#57392D]/15 bg-white/50 p-5">
              <p className="mb-3 text-xs font-semibold text-[#6F5D4E]">{t.social}</p>
              <SocialIconLinks className="flex gap-3" iconClassName="w-5 h-5" linkClassName="border-[#57392D]/40 text-[#57392D] hover:bg-[#57392D] hover:text-white" />
            </div>
            <p className="pt-2 text-sm text-[#4A3026]">
              {t.wholesale}{" "}
              <Link href="/wholesale" className="font-semibold text-[#57392D] underline">
                {t.wholesaleLink}
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
