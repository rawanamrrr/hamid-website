"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { CredentialsSignin } from "next-auth";
import { and, eq, getTableColumns, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, users, customers, roles, userRoles, carts, cartItems } from "@hamid/db";
import { loginSchema, registerSchema } from "@hamid/core";
import { signIn, signOut } from "@/auth";
import { getGuestCartToken, clearGuestCartCookie } from "@/lib/cart/guest-token";
import { enforceRateLimit } from "@/lib/rate-limit";
import { sendVerificationEmail } from "./email-verification";
import type { ActionResult } from "./rbac";

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const raw = Object.fromEntries(formData);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  // 10 attempts / 10 min per IP+email — blunts credential-stuffing / brute force
  // without locking out a user who just mistypes their password a few times.
  const limited = await enforceRateLimit("login", 10, 10 * 60 * 1000, parsed.data.email);
  if (!limited.ok) return { error: limited.error };

  try {
    const result = await signIn("credentials", { ...parsed.data, redirect: false });
    if (result?.error) return { error: "Invalid email or password." };
  } catch (err) {
    // With redirect:false this is expected to return { error } rather than
    // throw, but this NextAuth version throws CredentialsSignin on bad
    // credentials regardless — without this catch it surfaces as an
    // unhandled server error page instead of a friendly form message.
    if (err instanceof CredentialsSignin) return { error: "Invalid email or password." };
    throw err;
  }

  await mergeGuestCartIntoUser(parsed.data.email);

  const callbackUrl = typeof raw.callbackUrl === "string" && raw.callbackUrl ? raw.callbackUrl : "/";
  // Same-site paths only, so a crafted login link can't bounce people to another site.
  redirect(/^\/(?![/\\])/.test(callbackUrl) ? callbackUrl : "/");
}

export async function registerAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const raw = Object.fromEntries(formData);
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { fullName, email, phone, password } = parsed.data;

  // 5 accounts / hour per IP — registration abuse is lower-frequency by nature.
  const limited = await enforceRateLimit("register", 5, 60 * 60 * 1000);
  if (!limited.ok) return { error: limited.error };

  const [existing] = await db.select({ id: users.id, passwordHash: users.passwordHash }).from(users).where(eq(users.email, email)).limit(1);
  if (existing && existing.passwordHash) return { error: "An account with this email already exists." };

  const passwordHash = await bcrypt.hash(password, 12);
  let userId: number;

  if (existing) {
    // Passwordless account, auto-created from a prior guest checkout under
    // this email (see resolveOrCreateGuestCustomer in checkout/actions.ts) —
    // this registration "claims" it by attaching the chosen password, rather
    // than erroring or creating a duplicate account with the same email.
    userId = existing.id;
    await db.update(users).set({ phone, fullName, passwordHash }).where(eq(users.id, userId));

    const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.userId, userId)).limit(1);
    if (!customer) await db.insert(customers).values({ userId });
  } else {
    const [user] = await db
      .insert(users)
      .values({ email, phone, fullName, passwordHash, status: "active", emailVerifiedAt: null })
      .$returningId();
    userId = user.id;
    await db.insert(customers).values({ userId });
  }

  const [customerRole] = await db.select({ id: roles.id }).from(roles).where(eq(roles.slug, "customer")).limit(1);
  if (customerRole) {
    const [existingRole] = await db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, customerRole.id)))
      .limit(1);
    if (!existingRole) await db.insert(userRoles).values({ userId, roleId: customerRole.id });
  }

  after(() => sendVerificationEmail(userId, email, fullName).catch((err) => console.error("Verification email failed:", err)));

  try {
    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) return { error: "Account created — please sign in." };
  } catch (err) {
    if (err instanceof CredentialsSignin) return { error: "Account created — please sign in." };
    throw err;
  }

  await mergeGuestCartIntoUser(email);
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  // redirect:false because Auth.js would build an absolute URL from AUTH_URL,
  // which sent visitors to localhost when that variable was wrong.
  await signOut({ redirect: false });
  redirect("/");
}

/**
 * Re-parents any items from the anonymous guest cart onto the now-authenticated
 * user's cart. Goes by the email that was just signed in with: auth() still sees
 * the cookies this request arrived with, so it says nobody is signed in and the
 * cart was silently left behind.
 */
async function mergeGuestCartIntoUser(email: string) {
  const guestToken = await getGuestCartToken();
  if (!guestToken) return;

  const [[user], [guestCart], [userCart], guestItems, userItems] = await Promise.all([
    db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1),
    db.select({ id: carts.id }).from(carts).where(eq(carts.guestToken, guestToken)).limit(1),
    db.select({ id: carts.id }).from(carts).innerJoin(users, eq(users.id, carts.userId)).where(eq(users.email, email)).limit(1),
    db.select(getTableColumns(cartItems)).from(cartItems).innerJoin(carts, eq(carts.id, cartItems.cartId)).where(eq(carts.guestToken, guestToken)),
    db.select(getTableColumns(cartItems)).from(cartItems).innerJoin(carts, eq(carts.id, cartItems.cartId)).innerJoin(users, eq(users.id, carts.userId)).where(eq(users.email, email)),
  ]);
  if (!user || !guestCart) return;

  if (!userCart) {
    await db.update(carts).set({ userId: user.id, guestToken: null }).where(eq(carts.id, guestCart.id));
  } else {
    const isNew = (item: (typeof guestItems)[number]) => !userItems.some((u) => u.storeProductId === item.storeProductId);
    const added = guestItems.filter(isNew);
    await Promise.all([
      ...guestItems
        .filter((item) => !isNew(item))
        .map((item) =>
          db
            .update(cartItems)
            .set({ quantity: sql`${cartItems.quantity} + ${item.quantity}` })
            .where(eq(cartItems.id, userItems.find((u) => u.storeProductId === item.storeProductId)!.id)),
        ),
      ...(added.length > 0
        ? [
            db.insert(cartItems).values(
              added.map((item) => ({
                cartId: userCart.id,
                storeProductId: item.storeProductId,
                quantity: item.quantity,
                unitPriceSnapshot: item.unitPriceSnapshot,
                notes: item.notes,
              })),
            ),
          ]
        : []),
    ]);
    await db.delete(carts).where(eq(carts.id, guestCart.id));
  }

  await clearGuestCartCookie();
}
