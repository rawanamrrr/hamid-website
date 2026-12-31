import "server-only";
import { and, asc, eq, isNull, sql, sum, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/mysql-core";
import { db, carts, cartItems, storeProducts, storeProductTranslations, storeProductMedia, media } from "@hamid/db";
import { getSessionUser } from "@/lib/auth/rbac";
import { addCents, toCents, type Locale } from "@hamid/core";
import { getGuestCartToken } from "./guest-token";

export interface CartLineView {
  id: number;
  productId: number;
  slug: string;
  name: string;
  image: string | null;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  stockQty: number;
  categoryId: number;
}

export interface CartView {
  cartId: number | null;
  lines: CartLineView[];
  subtotalCents: number;
  itemCount: number;
}

/** Which cart belongs to this visitor, or null when they cannot have one yet. */
export async function ownCart() {
  const user = await getSessionUser();
  if (user) return eq(carts.userId, Number(user.id));
  const token = await getGuestCartToken();
  return token ? eq(carts.guestToken, token) : null;
}

/** The visitor's cart id as part of a bigger question, which saves asking for it first. */
export const cartIdOf = (mine: SQL) => db.select({ id: carts.id }).from(carts).where(mine).limit(1);

const nameHere = alias(storeProductTranslations, "name_here");
const nameEn = alias(storeProductTranslations, "name_en");

export async function getCart(locale: Locale = "en"): Promise<CartView> {
  const mine = await ownCart();
  if (!mine) return { cartId: null, lines: [], subtotalCents: 0, itemCount: 0 };

  // One question for the whole cart. Asked step by step (cart, items, products)
  // this was three waits in a row, at checkout twice over.
  const rows = await db
    .select({
      cartId: carts.id,
      item: cartItems,
      slug: storeProducts.slug,
      stockQty: storeProducts.stockQty,
      categoryId: storeProducts.categoryId,
      name: sql<string | null>`coalesce(${nameHere.name}, ${nameEn.name})`,
      image: sql<string | null>`(select ${media.url} from ${storeProductMedia} inner join ${media} on ${media.id} = ${storeProductMedia.mediaId} where ${storeProductMedia.productId} = ${cartItems.storeProductId} order by ${storeProductMedia.isPrimary} desc, ${storeProductMedia.sortOrder} limit 1)`,
    })
    .from(carts)
    .leftJoin(cartItems, eq(cartItems.cartId, carts.id))
    .leftJoin(storeProducts, and(eq(storeProducts.id, cartItems.storeProductId), isNull(storeProducts.deletedAt)))
    .leftJoin(nameHere, and(eq(nameHere.productId, cartItems.storeProductId), eq(nameHere.locale, locale)))
    .leftJoin(nameEn, and(eq(nameEn.productId, cartItems.storeProductId), eq(nameEn.locale, "en")))
    .where(eq(carts.id, cartIdOf(mine)))
    .orderBy(asc(cartItems.id));

  const lines: CartLineView[] = rows.flatMap(({ item, ...r }) => {
    if (!item) return [];
    const unitPriceCents = toCents(item.unitPriceSnapshot);
    return {
      id: item.id,
      productId: item.storeProductId,
      slug: r.slug ?? "",
      name: r.name ?? r.slug ?? "Product",
      image: r.image,
      unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: unitPriceCents * item.quantity,
      stockQty: r.stockQty ?? 0,
      categoryId: r.categoryId ?? 0,
    };
  });

  return {
    cartId: rows[0]?.cartId ?? null,
    lines,
    subtotalCents: addCents(...lines.map((l) => l.lineTotalCents)),
    itemCount: lines.reduce((total, l) => total + l.quantity, 0),
  };
}

/**
 * Lightweight count for the navbar badge — avoids the full getCart() join
 * (products + translations + media) on every single page load site-wide.
 */
export async function getCartItemCount(): Promise<number> {
  const mine = await ownCart();
  if (!mine) return 0;
  const [row] = await db.select({ total: sum(cartItems.quantity) }).from(cartItems).where(eq(cartItems.cartId, cartIdOf(mine)));
  return Number(row?.total ?? 0);
}
