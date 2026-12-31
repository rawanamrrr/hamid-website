import "server-only";
import { after } from "next/server";
import { db, activityLogs } from "@hamid/db";

/**
 * Wired into the highest-value mutations for Phase 1 (order status, payment
 * review, user role/status changes). Not yet called from every admin action
 * — extending coverage to the rest of the CRUD actions is a straightforward
 * follow-up (same one-line call at the end of each action).
 *
 * Written after the response: nobody should wait for the log to be able to go on.
 */
interface Activity {
  actorUserId: number | null;
  action: string;
  entityType: string;
  entityId?: number;
  changes?: Record<string, unknown>;
}

export async function logActivity(params: Activity) {
  after(async () => {
    try {
      await logActivityNow(params);
    } catch (err) {
      console.error(`Could not log "${params.action}":`, err);
    }
  });
}

/** For when the entry itself is what the person asked to save, so they must hear if it failed. */
export async function logActivityNow(params: Activity) {
  await db.insert(activityLogs).values({
    actorUserId: params.actorUserId,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    changes: params.changes ?? null,
  });
}
