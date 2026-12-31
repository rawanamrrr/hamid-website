import "server-only";
import { and, eq, isNull, or, type SQL } from "drizzle-orm";
import { db, discounts, discountProducts, discountCategories } from "@hamid/db";
import type { DiscountLike } from "@hamid/core";

async function findDiscounts(which: SQL | undefined): Promise<DiscountLike[]> {
  // Together: each is a round trip to a remote database.
  const [rows, prodLinks, catLinks] = await Promise.all([
    db.select().from(discounts).where(which),
    db
      .select({ discountId: discountProducts.discountId, storeProductId: discountProducts.storeProductId })
      .from(discountProducts)
      .innerJoin(discounts, eq(discounts.id, discountProducts.discountId))
      .where(which),
    db
      .select({ discountId: discountCategories.discountId, storeCategoryId: discountCategories.storeCategoryId })
      .from(discountCategories)
      .innerJoin(discounts, eq(discounts.id, discountCategories.discountId))
      .where(which),
  ]);

  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    value: r.value,
    scope: r.scope,
    code: r.code,
    minOrderTotal: r.minOrderTotal,
    maxUses: r.maxUses,
    perUserLimit: r.perUserLimit,
    usedCount: r.usedCount,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    isActive: r.isActive,
    productIds: prodLinks.filter((l) => l.discountId === r.id).map((l) => l.storeProductId),
    categoryIds: catLinks.filter((l) => l.discountId === r.id).map((l) => l.storeCategoryId),
  }));
}

const automatic = and(eq(discounts.isActive, true), isNull(discounts.code));

/** Codeless discounts apply automatically to every matching cart. */
export async function getAutoDiscounts(): Promise<DiscountLike[]> {
  return findDiscounts(automatic);
}

/** What can apply at checkout: the automatic discounts, plus the typed code's own (active or not). */
export async function getCheckoutDiscounts(code?: string): Promise<{ autoDiscounts: DiscountLike[]; codeDiscount: DiscountLike | null }> {
  // Codes are stored uppercase (admin auto-uppercases on save) — normalize
  // the lookup so a customer typing lowercase still matches.
  const wanted = code?.trim().toUpperCase();
  const all = await findDiscounts(wanted ? or(automatic, eq(discounts.code, wanted)) : automatic);
  return { autoDiscounts: all.filter((d) => !d.code), codeDiscount: all.find((d) => d.code) ?? null };
}
