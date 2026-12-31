import { and, gte, inArray, sql } from "drizzle-orm";
import { db, storeProducts } from "@hamid/db";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export interface StockLine {
  productId: number;
  name: string;
  quantity: number;
}

function perProduct(lines: StockLine[]) {
  const quantities = new Map<number, number>();
  for (const l of lines) quantities.set(l.productId, (quantities.get(l.productId) ?? 0) + l.quantity);
  const ids = [...quantities.keys()];
  const quantity = sql`(case ${storeProducts.id} ${sql.join(ids.map((id) => sql`when ${id} then ${quantities.get(id)}`), sql` `)} end)`;
  return { quantities, ids, quantity };
}

/**
 * Takes the items out of stock in one statement, however many there are. Each
 * product is only touched if it has enough left, so two people buying the last
 * one cannot both get it. False when something ran out: the caller must then
 * abort the transaction.
 */
export async function takeStock(tx: Tx, lines: StockLine[]): Promise<boolean> {
  if (lines.length === 0) return true;
  const { ids, quantity } = perProduct(lines);
  const [result] = await tx
    .update(storeProducts)
    .set({ stockQty: sql`${storeProducts.stockQty} - ${quantity}` })
    .where(and(inArray(storeProducts.id, ids), gte(storeProducts.stockQty, quantity)));
  return result.affectedRows === ids.length;
}

/** Names what ran out. Ask only after the transaction has ended: inside it, the items already taken would look short too. */
export async function findShortage(lines: StockLine[]): Promise<string> {
  const { quantities, ids } = perProduct(lines);
  const rows = await db.select({ id: storeProducts.id, stockQty: storeProducts.stockQty }).from(storeProducts).where(inArray(storeProducts.id, ids));
  const short = lines.find((l) => (rows.find((r) => r.id === l.productId)?.stockQty ?? 0) < quantities.get(l.productId)!);
  return (short ?? lines[0]).name;
}

export async function returnStock(tx: Tx, lines: StockLine[]): Promise<void> {
  if (lines.length === 0) return;
  const { ids, quantity } = perProduct(lines);
  await tx.update(storeProducts).set({ stockQty: sql`${storeProducts.stockQty} + ${quantity}` }).where(inArray(storeProducts.id, ids));
}
