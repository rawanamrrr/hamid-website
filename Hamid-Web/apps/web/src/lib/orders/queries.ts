import "server-only";
import { eq } from "drizzle-orm";
import { db, orders, orderItems, payments, paymentMethods, customers } from "@hamid/db";
import { getSessionUser } from "@/lib/auth/rbac";

/**
 * Guest orders are looked up by order number alone (the standard "guest order
 * tracking" pattern — no session exists to check ownership against). This
 * still applies even when the order has a customerId: a guest who checked
 * out with an email gets an account auto-created for them (see
 * resolveOrCreateGuestCustomer in checkout/actions.ts) without ever signing
 * in, so `customerId` alone doesn't mean "requires a session" anymore.
 *
 * Ownership is only enforced when someone IS signed in — a logged-in
 * customer can't browse another customer's order by guessing numbers, but an
 * anonymous visitor can always view an order by its number (same as before
 * guest-to-account auto-creation existed).
 */
export async function getOwnedOrder(orderNumber: string) {
  const user = await getSessionUser();
  const [[order], [customer]] = await Promise.all([
    db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1),
    user ? db.select({ id: customers.id }).from(customers).where(eq(customers.userId, Number(user.id))).limit(1) : [],
  ]);
  if (!order) return null;
  if (order.customerId && user && customer?.id !== order.customerId) return null;
  return order;
}

export async function getOrderDetail(orderNumber: string) {
  const orderId = db.select({ id: orders.id }).from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  const [order, items, [payment]] = await Promise.all([
    getOwnedOrder(orderNumber),
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)),
    db
      .select({ status: payments.status, methodCode: paymentMethods.code, methodName: paymentMethods.name })
      .from(payments)
      .innerJoin(paymentMethods, eq(paymentMethods.id, payments.methodId))
      .where(eq(payments.orderId, orderId))
      .limit(1),
  ]);
  // The ownership check decides whether any of it is shown.
  if (!order) return null;

  return { order, items, payment };
}
