import Image from "next/image";
import Link from "@/components/link";
import { getLocale } from "@/lib/i18n";
import { UI } from "@/lib/i18n/ui";
import { BRAND } from "@/lib/site";

export default async function NotFound() {
  const locale = await getLocale();
  const t = UI[locale].notFound;
  return (
    <main id="main-content" className="on-dark flex min-h-[100svh] flex-col items-center justify-center bg-gradient-to-b from-[#3A261E] to-[#1C120E] px-5 py-16 text-center">
      <Image
        src="/brand/wordmark-ar-nav.webp"
        alt={BRAND[locale]}
        width={166}
        height={64}
        priority
        style={{ filter: "brightness(0) invert(93%) sepia(18%) saturate(300%)" }}
      />
      <p className="mt-10 font-[family-name:var(--font-plus-jakarta)] text-7xl font-bold text-[#FFE2C6] md:text-8xl">404</p>
      <h1 className="mt-4 font-[family-name:var(--font-plus-jakarta)] text-2xl font-bold text-white md:text-4xl">{t.title}</h1>
      <p className="mt-3 max-w-md leading-relaxed text-[#EEE5D4]/85">{t.body}</p>
      <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
        <Link href="/" className="rounded-full bg-[#FFE2C6] px-10 py-3.5 text-sm font-semibold text-[#3A261E] transition-colors hover:bg-white">
          {t.home}
        </Link>
        <Link href="/menu" className="px-4 py-3 text-sm font-semibold text-[#FFE2C6] underline underline-offset-4 hover:text-white">
          {t.menu}
        </Link>
      </div>
    </main>
  );
}
