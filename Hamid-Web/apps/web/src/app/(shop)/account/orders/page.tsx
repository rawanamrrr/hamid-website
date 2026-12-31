import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { formatMoney, toCents } from "@hamid/core";
import { getSessionUser } from "@/lib/auth/rbac";
import { getOrCreateCustomer, getCustomerOrders } from "@/lib/account/queries";
import { getLocale } from "@/lib/i18n";
import { buildMetadata } from "@/lib/site";
import { UI } from "@/lib/i18n/ui";
import { META } from "@/lib/content/pages";
import { shopDate } from "@/lib/dates";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/account/orders", ...META.account[locale] }), robots: { index: false } };
}

export default async function AccountOrdersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?callbackUrl=/account/orders");

  const [locale, customer] = await Promise.all([getLocale(), getOrCreateCustomer(Number(user.id))]);
  const ui = UI[locale].account;
  const orders = await getCustomerOrders(customer.id);

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-16 md:py-16">
      <Link href="/account" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ChevronLeft size={16} className="rtl:rotate-180" /> {ui.title}
      </Link>
      <h1 className="mb-8 font-display text-2xl font-bold text-on-surface">{ui.orders}</h1>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-10 text-center">
          <p className="text-on-surface-variant">{ui.noOrders}</p>
          <Link href="/store" className="mt-4 inline-block font-semibold text-primary hover:underline">
            {ui.startShopping}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/order/${o.orderNumber}`}
              className="flex items-center justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 transition-colors hover:bg-surface-container"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-on-surface">{o.orderNumber}</p>
                <p className="text-xs text-on-surface-variant">{shopDate(o.placedAt, locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB")}</p>
              </div>
              <div className="text-end">
                <p className="font-semibold text-on-surface">{formatMoney(toCents(o.grandTotal), o.currency, locale)}</p>
                <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-xs text-on-surface-variant">
                  {UI[locale].status[o.status]}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
