"use server";

import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, pushSubscriptions } from "@hamid/db";
import { guardPermission, type ActionResult } from "@/lib/auth/rbac";
import { getLocale } from "@/lib/i18n";
import { sendTestPush } from "./send";

/** The server posts to this address, so accept only the browsers' own push services. */
const PUSH_HOSTS = ["googleapis.com", "google.com", "mozilla.com", "push.apple.com", "notify.windows.com"];
const endpointSchema = z
  .string()
  .max(2000)
  .url()
  .refine((value) => {
    const { protocol, hostname, port } = new URL(value);
    return protocol === "https:" && port === "" && PUSH_HOSTS.some((h) => hostname.endsWith(`.${h}`));
  });
const deviceSchema = z.object({
  endpoint: endpointSchema,
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{80,100}={0,2}$/),
    auth: z.string().regex(/^[\w-]{16,40}={0,2}$/),
  }),
});

const hash = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

/** Signs this browser up for order alerts, or hands it to whoever is signed in on it now. */
export async function savePushDeviceAction(input: unknown): Promise<ActionResult> {
  const guard = await guardPermission("orders.view");
  if ("error" in guard) return guard;
  const parsed = deviceSchema.safeParse(input);
  if (!parsed.success) return { error: "This browser's push service isn't supported." };

  const { endpoint, keys } = parsed.data;
  const values = { userId: Number(guard.id), endpoint, p256dh: keys.p256dh, auth: keys.auth, locale: await getLocale() };
  try {
    await db
      .insert(pushSubscriptions)
      .values({ ...values, endpointHash: hash(endpoint) })
      .onDuplicateKeyUpdate({ set: values });
  } catch (err) {
    console.error("Saving push device failed:", err);
    return { error: "Could not turn on alerts. Please try again." };
  }
  return { success: true };
}

export async function removePushDeviceAction(endpoint: string): Promise<ActionResult> {
  const guard = await guardPermission("orders.view");
  if ("error" in guard) return guard;
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpointHash, hash(String(endpoint))), eq(pushSubscriptions.userId, Number(guard.id))));
  return { success: true };
}

export async function sendTestPushAction(endpoint: string): Promise<ActionResult> {
  const guard = await guardPermission("orders.view");
  if ("error" in guard) return guard;
  const [device] = await db
    .select()
    .from(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpointHash, hash(String(endpoint))), eq(pushSubscriptions.userId, Number(guard.id))))
    .limit(1);
  if (!device || !(await sendTestPush(device))) return { error: "The test alert could not be sent." };
  return { success: true };
}
