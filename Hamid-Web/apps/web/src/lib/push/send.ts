import "server-only";
import { createECDH, hkdfSync } from "node:crypto";
import { sendNotification, WebPushError } from "web-push";
import { and, eq, inArray, or } from "drizzle-orm";
import { db, permissions, pushSubscriptions, rolePermissions, userPermissions, userRoles, users } from "@hamid/db";
import { formatMoney, type Locale } from "@hamid/core";
import { siteUrl } from "@/lib/site";
import { withDbTimeout } from "@/lib/db-timeout";

/**
 * The key pair phones use to check that a push really comes from this site.
 * Worked out from AUTH_SECRET, so there is nothing extra to configure or store.
 * If that secret ever changes, devices re-subscribe the next time they open the
 * dashboard (see usePushDevice).
 */
let keys: { publicKey: string; privateKey: string } | null = null;
function vapidKeys() {
  if (keys) return keys;
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  const privateKey = Buffer.from(hkdfSync("sha256", secret, "", "hamid web push vapid key", 32));
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(privateKey);
  keys = { publicKey: ecdh.getPublicKey().toString("base64url"), privateKey: privateKey.toString("base64url") };
  return keys;
}

export function getPushPublicKey(): string | null {
  try {
    return vapidKeys().publicKey;
  } catch {
    return null;
  }
}

export interface PushMessage {
  title: string;
  body: string;
  /** Path to open when it is tapped, without a language prefix. */
  url: string;
  /** A second message with the same tag replaces the first. */
  tag: string;
}

type Device = typeof pushSubscriptions.$inferSelect;

async function sendTo(device: Device, message: PushMessage): Promise<boolean> {
  const { publicKey, privateKey } = vapidKeys();
  const lang: Locale = device.locale === "ar" ? "ar" : "en";
  const origin = siteUrl();
  try {
    await sendNotification(
      { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
      JSON.stringify({ ...message, url: `/${lang}${message.url}`, lang }),
      {
        // Apple refuses a contact address on localhost.
        vapidDetails: { subject: origin.startsWith("https://") ? origin : "https://hamidafandi.com", publicKey, privateKey },
        TTL: 24 * 60 * 60,
        urgency: "high",
        timeout: 10_000,
      },
    );
    return true;
  } catch (err) {
    const status = err instanceof WebPushError ? err.statusCode : null;
    // The app was removed, or alerts were turned off on the phone itself.
    if (status === 404 || status === 410) {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, device.id));
    } else {
      console.error(`Push to device ${device.id} failed:`, status ?? (err instanceof Error ? err.message : err));
    }
    return false;
  }
}

/** Devices of active staff who may see orders right now, whatever they could see when they signed up. */
async function getOrderDevices(): Promise<Device[]> {
  const viaRole = db
    .select({ id: userRoles.userId })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(userRoles.roleId, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(permissions.slug, "orders.view"));
  const direct = db
    .select({ id: userPermissions.userId })
    .from(userPermissions)
    .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
    .where(eq(permissions.slug, "orders.view"));
  const rows = await db
    .select({ device: pushSubscriptions })
    .from(pushSubscriptions)
    .innerJoin(users, eq(pushSubscriptions.userId, users.id))
    .where(and(eq(users.status, "active"), or(inArray(users.id, viaRole), inArray(users.id, direct))));
  return rows.map((r) => r.device);
}

/** Tells every signed-up staff device about a new order. Never throws: the order is already saved. */
export async function notifyNewOrder(order: {
  id: number;
  number: string;
  totalCents: number;
  fulfillmentType: "delivery" | "pickup";
  customerName?: string | null;
}): Promise<void> {
  try {
    const devices = await withDbTimeout(getOrderDevices());
    await Promise.all(
      devices.map((device) => {
        const ar = device.locale === "ar";
        const kind = order.fulfillmentType === "delivery" ? (ar ? "توصيل" : "Delivery") : ar ? "استلام من الفرع" : "Pickup";
        return sendTo(device, {
          title: `${ar ? "طلب جديد" : "New order"} · ${formatMoney(order.totalCents, "EGP", ar ? "ar" : "en")}`,
          body: [order.customerName, kind, order.number].filter(Boolean).join(" · "),
          url: `/admin/orders/${order.id}`,
          tag: `order-${order.id}`,
        });
      }),
    );
  } catch (err) {
    console.error("New order push failed:", err);
  }
}

export async function sendTestPush(device: Device): Promise<boolean> {
  const ar = device.locale === "ar";
  return sendTo(device, {
    title: ar ? "الإشعارات تعمل ✅" : "Alerts are working ✅",
    body: ar ? "سيصلك إشعار مثل هذا مع كل طلب جديد." : "You'll get one like this for every new order.",
    url: "/admin/orders",
    tag: "test",
  });
}
