import { sql, type SQL } from "drizzle-orm";
import type { MySqlColumn } from "drizzle-orm/mysql-core";

/** Each id's place in the list, for saving a new order in one statement instead of one per row. */
export function positionOf(idColumn: MySqlColumn, orderedIds: number[]): SQL<number> {
  return sql<number>`(case ${idColumn} ${sql.join(orderedIds.map((id, i) => sql`when ${id} then ${i}`), sql` `)} end)`;
}
