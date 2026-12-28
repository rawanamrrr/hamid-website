import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter, Arsenal, Anton, Cairo, El_Messiri } from "next/font/google";
import "./globals.css";
import { getLocale, dir } from "@/lib/i18n";
import { getSiteName } from "@/lib/settings/queries";
import { withDbTimeout } from "@/lib/db-timeout";
import { BRAND, buildMetadata, siteUrl } from "@/lib/site";
import { ICON_FONT_URL } from "@/lib/icons";
import { UI } from "@/lib/i18n/ui";
import { META } from "@/lib/content/pages";
import { LocaleProvider } from "@/components/site/locale-provider";

// Brand identity fonts (see Hamid Launch Kit PDF): the kit specifies Optima
// for headings and Lovelo for subheadings/labels. Neither is a free/Google
// font — Optima is Monotype-licensed and Lovelo is a paid Fontfabric release
// not distributed via Google Fonts — so until the actual licensed font files
// are supplied, Arsenal (closest free heading substitute for Optima's flared
// humanist-sans character) and Anton (closest free match for Lovelo's bold
// geometric display weight) stand in. Swapping in the real files later is a
// one-line change here once they're available as local font assets.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const arsenal = Arsenal({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "700"],
});
const anton = Anton({
  subsets: ["latin"],
  variable: "--font-subheading",
  weight: ["400"],
  preload: false,
});
// Arabic body copy — Cairo has a full weight range and reads well at small sizes.
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  preload: false,
});
// Arabic headings/brand wordmark — El Messiri is the closest free stand-in
// for Lafet (a paid Arabic display face) available until the licensed font
// is supplied.
const elMessiri = El_Messiri({
  subsets: ["arabic"],
  variable: "--font-arabic-display",
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const [locale, siteName] = await Promise.all([getLocale(), withDbTimeout(getSiteName()).catch(() => null)]);
  const name = (locale === "ar" ? siteName?.ar : siteName?.en) || BRAND[locale];
  return {
    ...buildMetadata({ locale, path: "", title: `${name} | ${META.home[locale].title}`, description: META.home[locale].description }),
    metadataBase: new URL(siteUrl()),
    // The name under the icon on an iPhone's home screen.
    appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
  };
}

// Declared via the Viewport API (not manual <head> JSX) so Next guarantees it
// on every render path — error pages, streamed responses, etc. Without it,
// real phones render at ~980px virtual width and the desktop layout shows.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EEE5D4",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  // The admin dashboard's page content (tables, forms, buttons on individual
  // pages) isn't translated yet — only its chrome (sidebar/topbar) is — so
  // `dir` stays forced to ltr under /admin even for the Arabic locale,
  // otherwise the still-English page bodies would render mirrored
  // right-to-left. `lang`, however, follows the REAL locale regardless of
  // route: it doesn't affect layout/mirroring (only `dir` does), and it's
  // what the `html:lang(ar) body` rule in globals.css keys off to apply the
  // brand's Arabic font stack — forcing lang="en" here would leave the
  // admin sidebar's Arabic labels rendering in a system fallback font
  // instead of El Messiri/Cairo.
  const headersList = await headers();
  const isAdminRoute = (headersList.get("x-effective-pathname") ?? "").startsWith("/admin");
  const direction = isAdminRoute ? "ltr" : dir(locale);

  return (
    <html lang={locale} dir={direction} className="scroll-smooth" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={ICON_FONT_URL} rel="stylesheet" />
      </head>
      <body
        className={`${inter.variable} ${arsenal.variable} ${anton.variable} ${cairo.variable} ${elMessiri.variable} ${locale === "ar" ? "font-arabic" : ""}`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:rounded-lg focus:bg-black focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {UI[locale].skip}
        </a>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
