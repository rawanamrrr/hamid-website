import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { PackageSearch, MapPin, ChevronRight, LogOut } from "lucide-react";
import { formatMoney, toCents } from "@hamid/core";
import { db, users, type OrderStatus } from "@hamid/db";
import { getSessionUser } from "@/lib/auth/rbac";
import { getOrCreateCustomer, getCustomerOrders } from "@/lib/account/queries";
import { LogoutForm } from "@/components/auth/logout-form";
import { getLocale } from "@/lib/i18n";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { buildMetadata } from "@/lib/site";
import { UI } from "@/lib/i18n/ui";
import { META } from "@/lib/content/pages";
import { shopDate } from "@/lib/dates";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/account", ...META.account[locale] }), robots: { index: false } };
}

const ACTIVE_STATUSES: OrderStatus[] = ["pending", "confirmed", "preparing", "out_for_delivery", "ready_for_pickup"];

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?callbackUrl=/account");

  const [locale, customer] = await Promise.all([getLocale(), getOrCreateCustomer(Number(user.id))]);
  const [orders, [dbUser]] = await Promise.all([
    getCustomerOrders(customer.id),
    db.select({ emailVerifiedAt: users.emailVerifiedAt, createdAt: users.createdAt }).from(users).where(eq(users.id, Number(user.id))).limit(1),
  ]);

  const ui = UI[locale].account;
  const activeOrders = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const recentOrders = orders.slice(0, 3);
  const initial = (user.name ?? user.email ?? "?").trim().charAt(0).toUpperCase();
  const memberSince = dbUser?.createdAt ? new Date(dbUser.createdAt).getFullYear() : null;

  return (
    <div className="min-h-screen bg-[#EEE5D4]">
      {/* ── Profile header ── */}
      <div className="bg-[#000000] px-5 py-10 md:px-16 md:py-14">
        <div className="mx-auto flex max-w-3xl items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#57392D] font-[family-name:var(--font-plus-jakarta)] text-2xl font-bold text-white md:h-20 md:w-20 md:text-3xl">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-[family-name:var(--font-plus-jakarta)] text-2xl font-bold text-white md:text-3xl">
              {user.name ?? ui.title}
            </h1>
            <p className="mt-0.5 truncate text-sm text-white/70">{user.email}</p>
            {memberSince && (
              <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-[#FFE2C6]">
                {ui.memberSince} {memberSince}
              </p>
            )}
          </div>
          <LogoutForm>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-white hover:text-[#000000]"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>{ui.logout}</span>
            </button>
          </LogoutForm>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-5 py-8 md:py-10">
        {!dbUser?.emailVerifiedAt && (
          <div className="mb-6">
            <VerifyEmailBanner />
          </div>
        )}

        {/* ── Quick stats / links ── */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/account/orders"
            className="group flex items-center gap-4 rounded-2xl border border-[#e8d5bc]/60 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#FFE2C6] hover:shadow-[0_10px_24px_-12px_rgba(39,25,8,0.25)]"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#57392D]/10 text-[#57392D]">
              <PackageSearch size={20} aria-hidden="true" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-[#000000]">{ui.orders}</p>
              <p className="text-sm text-[#6F5D4E]">
                {ui.ordersCount} {orders.length}
                {activeOrders.length > 0 && ` · ${ui.active} ${activeOrders.length}`}
              </p>
            </div>
            <ChevronRight size={18} className="text-[#57392D] rtl:rotate-180" aria-hidden="true" />
          </Link>
          <Link
            href="/account/addresses"
            className="group flex items-center gap-4 rounded-2xl border border-[#e8d5bc]/60 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#FFE2C6] hover:shadow-[0_10px_24px_-12px_rgba(39,25,8,0.25)]"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#57392D]/10 text-[#57392D]">
              <MapPin size={20} aria-hidden="true" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-[#000000]">{ui.addresses}</p>
              <p className="text-sm text-[#6F5D4E]">{ui.addressesHint}</p>
            </div>
            <ChevronRight size={18} className="text-[#57392D] rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        {/* ── Recent orders ── */}
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-plus-jakarta)] text-lg font-bold text-[#000000]">{ui.recent}</h2>
            {orders.length > 3 && (
              <Link href="/account/orders" className="text-sm font-semibold text-[#57392D] hover:underline">
                {ui.viewAll}
              </Link>
            )}
          </div>
          {recentOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#e8d5bc] bg-white/60 p-10 text-center">
              <p className="text-sm text-[#6F5D4E]">{ui.noOrders}</p>
              <Link
                href="/store"
                className="mt-4 inline-block rounded-full bg-[#57392D] px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-[#412B22]"
              >
                {ui.startShopping}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((o) => {
                const active = ACTIVE_STATUSES.includes(o.status);
                return (
                  <Link
                    key={o.id}
                    href={`/order/${o.orderNumber}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8d5bc]/60 bg-white p-4 transition-colors hover:border-[#FFE2C6]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm font-semibold text-[#000000]">{o.orderNumber}</p>
                      <p className="text-xs text-[#6F5D4E]">{shopDate(o.placedAt, locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB")}</p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="text-sm font-bold text-[#000000]">{formatMoney(toCents(o.grandTotal), o.currency, locale)}</p>
                      <span
                        className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          o.status === "cancelled"
                            ? "bg-red-50 text-red-700"
                            : active
                              ? "bg-[#57392D]/10 text-[#57392D]"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {UI[locale].status[o.status]}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
