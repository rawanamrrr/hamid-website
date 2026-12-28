import { and, eq, gte, isNotNull, sql } from "drizzle-orm";
import { db, orders, orderItems, orderStatusHistory, storeProducts, type OrderStatus } from "@hamid/db";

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
      .select({ productId: orderItems.storeProductId, name: orderItems.nameSnapshot, quantity: orderItems.quantity })
      .from(orderItems)
      .where(and(eq(orderItems.orderId, orderId), isNotNull(orderItems.storeProductId)))
      .orderBy(orderItems.storeProductId);
    for (const item of items) {
      const product = eq(storeProducts.id, item.productId!);
      if (cancelling) {
        await tx.update(storeProducts).set({ stockQty: sql`${storeProducts.stockQty} + ${item.quantity}` }).where(product);
      } else {
        const [result] = await tx
          .update(storeProducts)
          .set({ stockQty: sql`${storeProducts.stockQty} - ${item.quantity}` })
          .where(and(product, gte(storeProducts.stockQty, item.quantity)));
        if (result.affectedRows === 0) throw new OrderStatusError(`Not enough stock of ${item.name} to bring this order back.`);
      }
      moved = true;
    }
  }

  await tx.update(orders).set({ status }).where(eq(orders.id, orderId));
  await tx.insert(orderStatusHistory).values({ orderId, status, note: change.note, changedBy: change.changedBy });
  return moved;
}
