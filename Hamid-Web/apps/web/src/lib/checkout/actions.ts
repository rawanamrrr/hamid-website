"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { eq, and, count, inArray, ne, sql } from "drizzle-orm";
import {
  db,
  users,
  customers,
  roles,
  userRoles,
  addresses,
  orders,
  orderItems,
  orderStatusHistory,
  orderDiscounts,
  discountRedemptions,
  discounts,
  payments,
  paymentMethods,
  carts,
  cartItems,
  media,
} from "@hamid/db";
import {
  checkoutSchema,
  type CheckoutInput,
  applyDiscountsToCart,
  computeOrderTotals,
  generateOrderNumber,
  toCents,
  fromCents,
  type CartLineLike,
} from "@hamid/core";
import { auth } from "@/auth";
import { getCart } from "@/lib/cart/queries";
import { getCheckoutDiscounts } from "@/lib/discounts/resolve";
import { getGuestCartToken, clearGuestCartCookie } from "@/lib/cart/guest-token";
import type { ActionResult } from "@/lib/auth/rbac";
import { sendEmail } from "@/lib/email/mailer";
import { getFlatDeliveryFee, getGovernorateFees, getInstapayDetails, getNotificationEmail, isGuestCheckoutEnabled } from "@/lib/settings/queries";
import { formatMoney } from "@hamid/core";
import { getLocale } from "@/lib/i18n";
import { findShortage, takeStock, type StockLine } from "@/lib/store/stock";
import { notifyNewOrder } from "@/lib/push/send";

/** Stock ran out between loading the page and placing the order. */
class OutOfStockError extends Error {}

/**
 * Delivery fee for a governorate: the per-governorate table from Admin →
 * Settings wins; the flat delivery_fee setting is the fallback for
 * unconfigured governorates (and when no table exists at all).
 */
async function getDeliveryFeeCents(governorate?: string | null): Promise<number> {
  if (governorate?.trim()) {
    const fees = await getGovernorateFees();
    const match = fees.find((g) => g.name.trim().toLowerCase() === governorate.trim().toLowerCase());
    if (match) return toCents(match.fee);
  }
  return toCents(await getFlatDeliveryFee());
}

/**
 * Shared by placeOrderAction (commits) and previewOrderTotalsAction (read-only,
 * powers the checkout page's live totals) so pricing logic can't drift between
 * what the customer sees and what they're actually charged.
 */
async function computeCheckoutPricing(
  fulfillmentType: "delivery" | "pickup",
  discountCode: string | undefined,
  governorate?: string | null | Promise<string | null>,
) {
  const session = await auth();
  const userId = session?.user ? Number(session.user.id) : null;

  // The names in the visitor's language are what gets stored on the order.
  const locale = await getLocale();
  // Together, not one after the other: each is a round trip to a remote database.
  const [cart, { autoDiscounts, codeDiscount }, deliveryFeeCents, [redemptions]] = await Promise.all([
    getCart(locale),
    getCheckoutDiscounts(discountCode),
    fulfillmentType === "delivery" ? Promise.resolve(governorate).then(getDeliveryFeeCents) : 0,
    discountCode && userId
      ? db
          .select({ value: count() })
          .from(discountRedemptions)
          .innerJoin(discounts, eq(discounts.id, discountRedemptions.discountId))
          .where(and(eq(discounts.code, discountCode.trim().toUpperCase()), eq(discountRedemptions.userId, userId)))
      : [],
  ]);

  const lines: CartLineLike[] = cart.lines.map((l) => ({
    productId: l.productId,
    categoryId: l.categoryId,
    unitPriceCents: l.unitPriceCents,
    quantity: l.quantity,
  }));

  const discountResult = applyDiscountsToCart(
    lines,
    autoDiscounts,
    codeDiscount ? { discount: codeDiscount, userRedemptionCount: redemptions?.value ?? 0 } : null,
  );

  const totals = computeOrderTotals({
    subtotalCents: discountResult.subtotalCents,
    discountTotalCents: discountResult.discountTotalCents,
    deliveryFeeCents,
  });

  return { cart, userId, codeDiscount, discountResult, totals };
}

export interface CheckoutTotalsPreview {
  subtotalCents: number;
  discountTotalCents: number;
  deliveryFeeCents: number;
  taxTotalCents: number;
  grandTotalCents: number;
  discountError?: string;
}

/** Read-only — recomputes totals as fulfillment type / discount code change, before the order is placed. */
export async function previewOrderTotalsAction(
  fulfillmentType: "delivery" | "pickup",
  discountCode: string | undefined,
  governorate?: string | null,
): Promise<ActionResult<CheckoutTotalsPreview>> {
  const code = discountCode?.trim() || undefined;
  const { cart, codeDiscount, discountResult, totals } = await computeCheckoutPricing(fulfillmentType, code, governorate);
  if (cart.lines.length === 0) {
    return { success: true, data: { subtotalCents: 0, discountTotalCents: 0, deliveryFeeCents: 0, taxTotalCents: 0, grandTotalCents: 0 } };
  }
  const discountError = code ? (codeDiscount ? discountResult.codeError : "This discount code doesn't exist.") : undefined;

  return {
    success: true,
    data: {
      subtotalCents: toCents(totals.subtotal),
      discountTotalCents: toCents(totals.discountTotal),
      deliveryFeeCents: toCents(totals.deliveryFee),
      taxTotalCents: toCents(totals.taxTotal),
      grandTotalCents: toCents(totals.grandTotal),
      discountError,
    },
  };
}

/** Only reads, so it can be asked together with everything else checkout needs. */
async function findGuestAccount(email: string) {
  const [[existingUser], [customerRole]] = await Promise.all([
    db
      .select({ id: users.id, passwordHash: users.passwordHash, customerId: customers.id })
      .from(users)
      .leftJoin(customers, eq(customers.userId, users.id))
      .where(eq(users.email, email))
      .limit(1),
    db.select({ id: roles.id }).from(roles).where(eq(roles.slug, "customer")).limit(1),
  ]);
  return { existingUser, customerRole };
}

/**
 * Guests who provide an email at checkout get an account created for them
 * automatically, so their order and address are there next time they sign
 * in. Deliberately does NOT attach the order to an existing password-
 * protected account just because someone typed that email — that would leak
 * a stranger's order history into their account. A pre-existing passwordless
 * (i.e. itself auto-created) account is safe to reuse/extend. The account has
 * no password yet; registerAction lets that email "claim" it later by
 * setting one, instead of bouncing with "already exists".
 */
async function resolveOrCreateGuestCustomer(
  contact: { name: string; phone: string },
  email: string,
  { existingUser, customerRole }: Awaited<ReturnType<typeof findGuestAccount>>,
): Promise<number | null> {
  if (existingUser) {
    if (existingUser.passwordHash) return null;
    if (existingUser.customerId) return existingUser.customerId;
    const [newCustomer] = await db.insert(customers).values({ userId: existingUser.id }).$returningId();
    return newCustomer.id;
  }

  const [userRow] = await db
    .insert(users)
    .values({ email, phone: contact.phone || null, fullName: contact.name, passwordHash: null, status: "active" })
    .$returningId();
  const [[customerRow]] = await Promise.all([
    db.insert(customers).values({ userId: userRow.id }).$returningId(),
    customerRole ? db.insert(userRoles).values({ userId: userRow.id, roleId: customerRole.id }) : null,
  ]);

  return customerRow.id;
}

/** Redirects to the order page on success, so it only ever returns an error. */
export async function placeOrderAction(input: CheckoutInput): Promise<{ error: string }> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid checkout details." };
  const data = parsed.data;

  // Defense in depth — the checkout page already redirects guests to /login
  // when this setting is off, but a direct call to this action shouldn't be
  // able to bypass it.
  const session = await auth();
  if (!session?.user && !(await isGuestCheckoutEnabled())) {
    return { error: "Guest checkout is currently disabled. Please sign in to place an order." };
  }

  const isDelivery = data.fulfillmentType === "delivery";
  const isInstapay = data.paymentMethodCode === "instapay";
  const signedInId = session?.user ? Number(session.user.id) : null;

  const guestEmail = signedInId ? undefined : data.guestContact?.email?.trim();

  // Must belong to this customer — otherwise anyone could pass an arbitrary
  // addressId and have their order shipped to/reveal a stranger's saved
  // delivery address.
  const savedAddress =
    isDelivery && data.addressId && signedInId
      ? db
          .select({ id: addresses.id, governorate: addresses.governorate })
          .from(addresses)
          .innerJoin(customers, eq(customers.id, addresses.customerId))
          .where(and(eq(addresses.id, data.addressId), eq(customers.userId, signedInId)))
          .limit(1)
          .then(([row]) => row ?? null)
      : Promise.resolve(null);

  // Everything that only reads is asked for together: one after the other, the
  // customer waited through a dozen round trips before the order was even started.
  const [{ cart, userId, codeDiscount, discountResult, totals }, ownedAddress, [method], instapay, [proof], [customer], guestAccount] = await Promise.all([
    // The governorate determines the delivery fee.
    computeCheckoutPricing(
      data.fulfillmentType,
      data.discountCode,
      data.newAddress?.governorate ?? savedAddress.then((a) => a?.governorate ?? null),
    ),
    savedAddress,
    db.select().from(paymentMethods).where(and(eq(paymentMethods.code, data.paymentMethodCode), eq(paymentMethods.isActive, true))).limit(1),
    isInstapay ? getInstapayDetails() : null,
    // Only a screenshot uploaded through checkout counts, not any media id.
    isInstapay
      ? db
          .select({ id: media.id })
          .from(media)
          .where(and(eq(media.id, data.paymentProofMediaId ?? 0), eq(media.folder, "payment-proofs"), eq(media.isPrivate, true)))
          .limit(1)
      : [],
    signedInId ? db.select({ id: customers.id }).from(customers).where(eq(customers.userId, signedInId)).limit(1) : [],
    guestEmail ? findGuestAccount(guestEmail) : null,
  ]);
  if (cart.lines.length === 0) return { error: "Your cart is empty." };

  for (const line of cart.lines) {
    if (line.quantity > line.stockQty) return { error: `${line.name} no longer has enough stock.` };
  }

  // An invalid/inapplicable/expired discount code doesn't block checkout —
  // the checkout page already surfaces why it didn't apply (see
  // previewOrderTotalsAction); the order simply proceeds without that discount.

  if (!method) return { error: "Selected payment method is not available." };
  if (isInstapay) {
    if (!instapay?.number) return { error: "Selected payment method is not available." };
    if (!proof) return { error: "Please upload your InstaPay payment screenshot." };
  }
  if (isDelivery && data.addressId && !ownedAddress) return { error: "That saved address is no longer available." };
  if (isDelivery && !data.addressId && !data.newAddress) return { error: "A delivery address is required." };

  let customerId: number | null = customer?.id ?? null;
  if (guestEmail && guestAccount) customerId = await resolveOrCreateGuestCustomer(data.guestContact!, guestEmail, guestAccount);

  // ── Address (delivery only) ───────────────────────────────────────────
  let addressId: number | null = ownedAddress?.id ?? null;
  if (isDelivery && !addressId && data.newAddress) {
    const guestToken = customerId ? null : await getGuestCartToken();
    const [row] = await db
      .insert(addresses)
      .values({ ...data.newAddress, customerId, guestToken })
      .$returningId();
    addressId = row.id;
    if (customerId && data.newAddress.isDefault) {
      // Only one saved address should be "the" default per customer.
      const others = and(eq(addresses.customerId, customerId), ne(addresses.id, row.id));
      after(() => db.update(addresses).set({ isDefault: false }).where(others).catch((err) => console.error("Could not reset the default address:", err)));
    }
  }

  // ── Create order ──────────────────────────────────────────────────────
  const orderNumber = generateOrderNumber();
  const stockLines: StockLine[] = cart.lines.map((l) => ({ productId: l.productId, name: l.name, quantity: l.quantity }));

  let orderId: number;
  try {
  orderId = await db.transaction(async (tx) => {
    const [orderRow] = await tx
      .insert(orders)
      .values({
        orderNumber,
        customerId,
        // For logged-in customers this is normally redundant with their
        // account details, but for Pickup it may be a different name/phone
        // (who's actually collecting the order) — keep it whenever provided.
        guestContact: data.guestContact ?? null,
        channel: "web",
        status: "pending",
        fulfillmentType: data.fulfillmentType,
        addressId,
        subtotal: totals.subtotal,
        discountTotal: totals.discountTotal,
        taxTotal: totals.taxTotal,
        deliveryFee: totals.deliveryFee,
        grandTotal: totals.grandTotal,
      })
      .$returningId();

    await tx.insert(orderItems).values(
      cart.lines.map((l) => ({
        orderId: orderRow.id,
        storeProductId: l.productId,
        nameSnapshot: l.name,
        unitPrice: (l.unitPriceCents / 100).toFixed(2),
        quantity: l.quantity,
        lineTotal: (l.lineTotalCents / 100).toFixed(2),
      })),
    );

    await tx.insert(orderStatusHistory).values({ orderId: orderRow.id, status: "pending", note: "Order placed." });

    if (discountResult.appliedDiscounts.length > 0) {
      // Each row gets that discount's own share (already split proportionally
      // by applyDiscountsToCart when multiple discounts stack) — not the
      // combined order total, which would over-report every discount's impact.
      await tx.insert(orderDiscounts).values(
        discountResult.appliedDiscounts.map((a) => ({
          orderId: orderRow.id,
          discountId: a.discountId,
          code: a.isCode ? codeDiscount?.code ?? null : null,
          amount: fromCents(a.amountCents),
        })),
      );
      await tx
        .update(discounts)
        .set({ usedCount: sql`${discounts.usedCount} + 1` })
        .where(inArray(discounts.id, discountResult.appliedDiscounts.map((a) => a.discountId)));
      const redeemed = discountResult.appliedDiscounts.filter((a) => a.isCode);
      if (redeemed.length > 0) {
        await tx.insert(discountRedemptions).values(
          redeemed.map((a) => ({ discountId: a.discountId, orderId: orderRow.id, userId, amount: fromCents(a.amountCents) })),
        );
      }
    }

    await tx.insert(payments).values({
      orderId: orderRow.id,
      methodId: method.id,
      amount: totals.grandTotal,
      // InstaPay orders arrive with proof already attached (required at
      // checkout — see checkoutSchema) so they go straight to "submitted"
      // for admin review, skipping the otherwise-meaningless "pending" state.
      status: data.paymentMethodCode === "instapay" ? "submitted" : "pending",
      proofMediaId: data.paymentMethodCode === "instapay" ? data.paymentProofMediaId : null,
    });

    if (cart.cartId) await tx.delete(cartItems).where(eq(cartItems.cartId, cart.cartId));

    // Two concurrent checkouts can both pass the earlier read-only check; this
    // one cannot be passed twice. If something ran out in between, abort the
    // whole order rather than sell what we don't have. Last, so other orders
    // for the same product wait as little as possible.
    if (!(await takeStock(tx, stockLines))) throw new OutOfStockError();

    return orderRow.id;
  });
  } catch (err) {
    if (err instanceof OutOfStockError) return { error: `${await findShortage(stockLines)} no longer has enough stock.` };
    console.error("placeOrderAction failed:", err);
    return { error: "Could not place your order. Please try again." };
  }

  if (!customerId) await clearGuestCartCookie();

  const recipientEmail = session?.user?.email ?? data.guestContact?.email;
  const recipientName = session?.user?.name ?? data.guestContact?.name ?? "there";

  const { cartId } = cart;
  if (cartId) {
    after(() => db.update(carts).set({ status: "converted" }).where(eq(carts.id, cartId)).catch((err) => console.error("Could not mark the cart as used:", err)));
  }

  after(() =>
    notifyNewOrder({
      id: orderId,
      number: orderNumber,
      totalCents: toCents(totals.grandTotal),
      fulfillmentType: data.fulfillmentType,
      customerName: data.guestContact?.name ?? session?.user?.name,
    }),
  );

  // Emails go out after the response, so a slow mail server never holds up the customer.
  after(async () => {
  if (recipientEmail) {
    const itemsHtml = cart.lines
      .map((l) => `<li>${l.name} × ${l.quantity} — ${formatMoney(l.lineTotalCents)}</li>`)
      .join("");
    const itemsText = cart.lines.map((l) => `- ${l.name} x${l.quantity} — ${formatMoney(l.lineTotalCents)}`).join("\n");
    // The order is already saved: a mail failure must not look like a failed order.
    await sendEmail({
      to: recipientEmail,
      subject: `Order confirmed — ${orderNumber}`,
      text: `Hello ${recipientName},\n\nThanks for your order! Your order ${orderNumber} has been received.\n\n${itemsText}\n\nTotal: ${formatMoney(toCents(totals.grandTotal))}\n\nTrack it at: ${(process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "")}/order/${orderNumber}`,
      html: `<p>Hello ${recipientName},</p><p>Thanks for your order! Your order <strong>${orderNumber}</strong> has been received.</p><ul>${itemsHtml}</ul><p>Total: <strong>${formatMoney(toCents(totals.grandTotal))}</strong></p><p><a href="${(process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "")}/order/${orderNumber}">Track your order</a></p>`,
    }).catch((err) => console.error("Order confirmation email failed:", err));
  }

  // Admin alert — configurable address in Admin → Settings. Never let a mail
  // failure affect the customer's already-committed order.
  try {
    const adminEmail = await getNotificationEmail();
    if (adminEmail) {
      const summaryText = cart.lines.map((l) => `- ${l.name} x${l.quantity} — ${formatMoney(l.lineTotalCents)}`).join("\n");
      const summaryHtml = cart.lines.map((l) => `<li>${l.name} × ${l.quantity} — ${formatMoney(l.lineTotalCents)}</li>`).join("");
      const adminUrl = `${(process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "")}/admin/orders`;
      const who = recipientName !== "there" ? recipientName : recipientEmail ?? "Guest";
      await sendEmail({
        to: adminEmail,
        subject: `New order ${orderNumber} — ${formatMoney(toCents(totals.grandTotal))}`,
        text: `New ${data.fulfillmentType} order ${orderNumber} from ${who}.\n\n${summaryText}\n\nTotal: ${formatMoney(toCents(totals.grandTotal))}\n\nManage: ${adminUrl}`,
        html: `<p>New <strong>${data.fulfillmentType}</strong> order <strong>${orderNumber}</strong> from ${who}.</p><ul>${summaryHtml}</ul><p>Total: <strong>${formatMoney(toCents(totals.grandTotal))}</strong></p><p><a href="${adminUrl}">Open the orders dashboard</a></p>`,
      });
    }
  } catch (err) {
    console.error("Admin order notification failed:", err);
  }
  });

  // Redirecting here, not in the browser: the cart is empty now, and re-rendering
  // the checkout page would send the customer to the empty cart instead.
  redirect(`/${await getLocale()}/order/${orderNumber}`);
}
