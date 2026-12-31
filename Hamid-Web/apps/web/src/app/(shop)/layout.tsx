import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getDict, getLocale } from "@/lib/i18n";
import { getSessionUser } from "@/lib/auth/rbac";
import { getCartItemCount } from "@/lib/cart/queries";
import { FALLBACK_BRANCHES, getBranches, localizeBranch } from "@/lib/branches/queries";
import { withDbTimeout } from "@/lib/db-timeout";
import { cookies } from "next/headers";
import { AnalyticsConsent } from "@/components/site/analytics-consent";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { CONSENT_COOKIE } from "@/lib/consent";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The nav's session/cart lookups are non-critical — if the DB blips or
  // hangs, render the page logged-out with an empty badge instead of failing
  // (or stalling) every route.
  // Not waited for: the page would stand still for the little number on the cart.
  const cartCount = withDbTimeout(getCartItemCount()).catch(() => 0);
  const [locale, dict, user, branches] = await Promise.all([
    getLocale(),
    getDict(),
    withDbTimeout(getSessionUser()).catch(() => null),
    withDbTimeout(getBranches()).catch(() => []),
  ]);
  const consent = (await cookies()).get(CONSENT_COOKIE)?.value;
  const gaId = /^G-[A-Z0-9]+$/.test(process.env.GA_MEASUREMENT_ID ?? "") ? process.env.GA_MEASUREMENT_ID! : null;
  const localizedBranches = (branches.length > 0 ? branches : FALLBACK_BRANCHES).map((b) => localizeBranch(b, locale));

  return (
    <>
      <Navbar dict={{ nav: dict.nav, product: dict.product }} locale={locale} user={user} cartCount={cartCount} />
      <main id="main-content">{children}</main>
      <Footer dict={{ footer: dict.footer }} branches={localizedBranches} />
      <WhatsAppButton />
      <AnalyticsConsent initial={consent === "all" || consent === "essential" ? consent : null} gaId={gaId} />
    </>
  );
}
