import type { Metadata } from "next";
import { getCart } from "@/lib/cart/queries";
import { getDict, getLocale } from "@/lib/i18n";
import { CartView } from "@/components/cart/cart-view";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/cart", ...META.cart[locale] }), robots: { index: false } };
}

export default async function CartPage() {
  const locale = await getLocale();
  const [cart, dict] = await Promise.all([getCart(locale), getDict()]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 md:px-16 md:py-16">
      <h1 className="mb-8 font-display text-3xl font-bold text-on-surface">{dict.cart.title}</h1>
      <CartView lines={cart.lines} subtotalCents={cart.subtotalCents} dict={{ cart: dict.cart }} />
    </div>
  );
}
