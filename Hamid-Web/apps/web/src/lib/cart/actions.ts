"use server";

import { refresh } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, carts, cartItems, storeProducts } from "@hamid/db";
import { cartItemInputSchema } from "@hamid/core";
import { getSessionUser, type ActionResult } from "@/lib/auth/rbac";
import { ensureGuestCartToken } from "./guest-token";
import { cartIdOf, ownCart } from "./queries";

// Re-renders what the customer is looking at, including the badge in the header.
// Not revalidatePath("/", "layout"): that also threw away the whole site's saved
// menu, products and settings, so one customer adding to their cart made the next
// page slow for everybody.
function refreshCart() {
  refresh();
}

async function createCart(): Promise<number> {
  const user = await getSessionUser();
  const owner = user ? { userId: Number(user.id) } : { guestToken: await ensureGuestCartToken() };
  const [row] = await db.insert(carts).values({ ...owner, status: "active" }).$returningId();
  return row.id;
}

export async function addToCartAction(storeProductId: number, quantity = 1): Promise<ActionResult> {
  const parsed = cartItemInputSchema.safeParse({ storeProductId, quantity });
  if (!parsed.success) return { error: "Invalid request." };

  // A thrown DB error here would surface as an unhandled client-side failure
  // with no feedback — translate everything into an { error } the UI can show.
  try {
    const mine = await ownCart();
    const [[product], [cart]] = await Promise.all([
      db.select().from(storeProducts).where(eq(storeProducts.id, storeProductId)).limit(1),
      mine
        ? db
            .select({ id: carts.id, lineId: cartItems.id, quantity: cartItems.quantity })
            .from(carts)
            .leftJoin(cartItems, and(eq(cartItems.cartId, carts.id), eq(cartItems.storeProductId, storeProductId)))
            .where(eq(carts.id, cartIdOf(mine)))
            .limit(1)
        : [],
    ]);
    if (!product || !product.isActive || product.deletedAt) return { error: "This product is not available." };
    const newQty = (cart?.quantity ?? 0) + quantity;
    if (newQty > product.stockQty) return { error: "Not enough stock available." };

    if (cart?.lineId) {
      await db.update(cartItems).set({ quantity: newQty }).where(eq(cartItems.id, cart.lineId));
    } else {
      const cartId = cart?.id ?? (await createCart());
      await db.insert(cartItems).values({ cartId, storeProductId, quantity, unitPriceSnapshot: product.price });
    }
  } catch (err) {
    console.error("addToCartAction failed:", err);
    return { error: "Couldn't add to cart — please try again." };
  }

  refreshCart();
  return { success: true };
}

export async function updateCartItemQuantityAction(cartItemId: number, quantity: number): Promise<ActionResult> {
  if (quantity < 1) return removeCartItemAction(cartItemId);

  // Scoped to the caller's own cart: line ids are sequential, so an unscoped
  // lookup would let anyone edit a stranger's cart.
  const mine = await ownCart();
  if (!mine || !Number.isInteger(quantity) || quantity > 50) return { error: "Item not found." };
  const [line] = await db
    .select({ stockQty: storeProducts.stockQty, deletedAt: storeProducts.deletedAt })
    .from(cartItems)
    .innerJoin(storeProducts, eq(storeProducts.id, cartItems.storeProductId))
    .where(and(eq(cartItems.id, cartItemId), eq(cartItems.cartId, cartIdOf(mine))))
    .limit(1);
  if (!line) return { error: "Item not found." };
  if (line.deletedAt) return { error: "This product is no longer available." };
  if (quantity > line.stockQty) return { error: "Not enough stock available." };

  await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, cartItemId));
  refreshCart();
  return { success: true };
}

export async function removeCartItemAction(cartItemId: number): Promise<ActionResult> {
  const mine = await ownCart();
  if (!mine) return { error: "Item not found." };
  await db.delete(cartItems).where(and(eq(cartItems.id, cartItemId), eq(cartItems.cartId, cartIdOf(mine))));
  refreshCart();
  return { success: true };
}
