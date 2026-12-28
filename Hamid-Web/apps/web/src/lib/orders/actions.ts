"use server";

import { revalidatePath } from "next/cache";
import { db, type OrderStatus } from "@hamid/db";
import { guardPermission, type ActionResult } from "@/lib/auth/rbac";
import { logActivity } from "@/lib/activity/log";
import { changeOrderStatus, OrderStatusError } from "./status";

const VALID_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "ready_for_pickup",
  "completed",
  "cancelled",
];

export async function updateOrderStatusAction(orderId: number, status: OrderStatus, note?: string): Promise<ActionResult> {
  const guard = await guardPermission("orders.manage");
  if ("error" in guard) return guard;

  if (!VALID_STATUSES.includes(status)) return { error: "Invalid status." };

  let stockChanged: boolean;
  try {
    stockChanged = await db.transaction((tx) => changeOrderStatus(tx, { orderId, status, note: note || null, changedBy: Number(guard.id) }));
  } catch (err) {
    if (err instanceof OrderStatusError) return { error: err.message };
    throw err;
  }

  await logActivity({ actorUserId: Number(guard.id), action: "order.status_changed", entityType: "order", entityId: orderId, changes: { status } });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  if (stockChanged) {
    revalidatePath("/admin/store/products");
    revalidatePath("/store");
    revalidatePath("/");
  }
  return { success: true };
}
