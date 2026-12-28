import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, paymentMethods, users } from "@hamid/db";
import { getCart } from "@/lib/cart/queries";
import { getSessionUser } from "@/lib/auth/rbac";
import { getDict, getLocale } from "@/lib/i18n";
import { getGovernorateFees, getInstapayDetails, isGuestCheckoutEnabled } from "@/lib/settings/queries";
import { getCustomerAddresses } from "@/lib/addresses/queries";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/checkout", ...META.checkout[locale] }), robots: { index: false } };
}

export default async function CheckoutPage() {
  const locale = await getLocale();
  const [cart, user, methods, dict, governorateFees, instapayDetails, guestCheckoutEnabled] = await Promise.all([
    getCart(locale),
    getSessionUser(),
    db.select().from(paymentMethods).where(eq(paymentMethods.isActive, true)).orderBy(asc(paymentMethods.sortOrder)),
    getDict(),
    getGovernorateFees(),
    getInstapayDetails(),
    isGuestCheckoutEnabled(),
  ]);

  if (cart.lines.length === 0) redirect("/cart");
  if (!user && !guestCheckoutEnabled) redirect("/login?callbackUrl=/checkout");

  // SessionUser doesn't carry phone — pull it (plus a name/email fallback)
  // straight from the account so the Pickup contact card can be prefilled
  // even when logged in, without forcing a re-type.
  let accountContact: { name: string; phone: string; email: string } | null = null;
  let savedAddresses: Awaited<ReturnType<typeof getCustomerAddresses>> = [];
  if (user) {
    const [row] = await db.select({ fullName: users.fullName, phone: users.phone, email: users.email }).from(users).where(eq(users.id, Number(user.id))).limit(1);
    if (row) accountContact = { name: row.fullName, phone: row.phone ?? "", email: row.email };
    savedAddresses = await getCustomerAddresses(Number(user.id));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-5 md:px-10 md:py-14">
      <h1 className="mb-6 font-display text-3xl font-bold text-on-surface">{dict.checkout.title}</h1>
      <CheckoutForm
        isLoggedIn={!!user}
        accountContact={accountContact}
        savedAddresses={savedAddresses}
        instapayDetails={instapayDetails}
        paymentMethods={methods
          // Without a number there is nowhere to transfer to.
          .filter((m) => m.code !== "instapay" || instapayDetails.number)
          .map((m) => ({ code: m.code, name: m.name }))}
        dict={dict}
        locale={locale}
        cartLines={cart.lines}
        initialSubtotalCents={cart.subtotalCents}
        governorates={governorateFees.map((g) => g.name)}
      />
    </div>
  );
}
