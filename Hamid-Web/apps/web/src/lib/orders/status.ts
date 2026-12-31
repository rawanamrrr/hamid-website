import { eq } from "drizzle-orm";
import { db, orders, orderItems, orderStatusHistory, storeProducts, type OrderStatus } from "@hamid/db";
import { returnStock, takeStock } from "@/lib/store/stock";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Its message is written for the person changing the order. */
export class OrderStatusError extends Error {}

/**
 * Changes an order's status and keeps the stock right with it. Checkout takes the items out of
 * stock, so cancelling puts them back, and bringing a cancelled order back takes them out again.
 * Returns whether the stock changed.
 */
export async function changeOrderStatus(tx: Tx, change: { orderId: number; status: OrderStatus; note: string | null; changedBy: number }): Promise<boolean> {
  const { orderId, status } = change;
  // Locked, so two people cancelling at once cannot put the same items back twice.
  const [order] = await tx.select({ status: orders.status }).from(orders).where(eq(orders.id, orderId)).limit(1).for("update");
  if (!order) throw new OrderStatusError("Order not found.");

  const cancelling = status === "cancelled" && order.status !== "cancelled";
  const reviving = status !== "cancelled" && order.status === "cancelled";
  let moved = false;

  if (cancelling || reviving) {
    const items = await tx
      .select({ productId: storeProducts.id, name: orderItems.nameSnapshot, quantity: orderItems.quantity, stockQty: storeProducts.stockQty })
      .from(orderItems)
      .innerJoin(storeProducts, eq(storeProducts.id, orderItems.storeProductId))
      .where(eq(orderItems.orderId, orderId))
      .orderBy(storeProducts.id)
      // Locked too, so the stock read here is still true when it is changed below.
      .for("update");
    if (cancelling) await returnStock(tx, items);
    else if (!(await takeStock(tx, items))) {
      const short = items.find((i) => i.stockQty < i.quantity) ?? items[0];
      throw new OrderStatusError(`Not enough stock of ${short.name} to bring this order back.`);
    }
    moved = items.length > 0;
  }

  await tx.update(orders).set({ status }).where(eq(orders.id, orderId));
  await tx.insert(orderStatusHistory).values({ orderId, status, note: change.note, changedBy: change.changedBy });
  return moved;
}
