import { getDict, getLocale } from "@/lib/i18n";
import { getBranches, localizeBranch, FALLBACK_BRANCHES } from "@/lib/branches/queries";
import { withDbTimeout } from "@/lib/db-timeout";
import { ContactList } from "@/components/site/contact-list";

/** Home page location block. The map is a picture that opens Google Maps, so nothing from Google loads here. */
export default async function Locations() {
  const [dict, locale, rows] = await Promise.all([getDict(), getLocale(), withDbTimeout(getBranches()).catch(() => [])]);
  const branch = localizeBranch(rows[0] ?? FALLBACK_BRANCHES[0], locale);
  const mapUrl = branch.mapUrl ?? FALLBACK_BRANCHES[0].mapUrl!;
  const t = dict.home.locations;

  return (
    <section id="location" className="bg-[#FFE2C6] py-12 md:py-20">
      <div className="mx-auto grid max-w-[1280px] items-center gap-6 px-5 md:grid-cols-[1fr_1.6fr] md:gap-10 md:px-16">
        <div>
          <h2 className="font-[family-name:var(--font-plus-jakarta)] text-2xl font-semibold text-black md:text-[32px]">{t.title}</h2>
          <p className="mt-2 text-sm text-[#4A3026] md:text-base">{t.subtitle}</p>
          <div className="luxury-shadow mt-6 rounded-3xl bg-white p-5 md:p-6">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="material-symbols-outlined text-xl text-[#57392D]">location_on</span>
              <div>
                <h3 className="font-bold text-black">{branch.name}</h3>
                {branch.address && <p className="text-sm text-[#4A3026]">{branch.address}</p>}
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 text-sm text-[#4A3026]">
              <span aria-hidden="true" className="material-symbols-outlined text-xl text-[#57392D]">schedule</span>
              {branch.hours ?? t.openDailyHours}
            </div>
            <ContactList whatsappLabel={dict.footer.whatsapp} className="mt-1 text-sm" linkClassName="text-[#4A3026] hover:text-[#57392D]" iconClassName="text-[#57392D]" />
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#57392D] text-sm font-semibold text-white transition-colors hover:bg-[#412B22]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">directions</span>
              {t.getDirections}
            </a>
          </div>
        </div>
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="luxury-shadow block overflow-hidden rounded-3xl">
          <img
            src="/photos/map-mansoura.webp"
            alt={`${t.getDirections}: ${branch.address ?? branch.name}`}
            width={1082}
            height={667}
            loading="lazy"
            className="h-60 w-full object-cover transition-transform duration-500 hover:scale-105 md:h-[440px]"
          />
        </a>
      </div>
    </section>
  );
}
