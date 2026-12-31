import { eq } from "drizzle-orm";
import { db, users, userRoles, roles, rolePermissions, permissions, userPermissions } from "@hamid/db";

export interface UserAccess {
  roles: string[];
  permissions: string[];
}

/**
 * Resolves a user's current roles + effective permissions straight from the
 * database. Effective permissions = union(role permissions, per-user
 * overrides). Returns null for a missing or non-active account so callers can
 * revoke access (e.g. a suspended user loses dashboard access on next sync).
 * Asked all at once: the database can be far away, so each extra step is felt.
 */
export async function loadUserAccess(userId: number): Promise<UserAccess | null> {
  const [[user], roleRows, permRows, overrideRows] = await Promise.all([
    db.select({ status: users.status }).from(users).where(eq(users.id, userId)).limit(1),
    db.select({ slug: roles.slug }).from(userRoles).innerJoin(roles, eq(userRoles.roleId, roles.id)).where(eq(userRoles.userId, userId)),
    db
      .select({ slug: permissions.slug })
      .from(userRoles)
      .innerJoin(rolePermissions, eq(userRoles.roleId, rolePermissions.roleId))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(userRoles.userId, userId)),
    db
      .select({ slug: permissions.slug })
      .from(userPermissions)
      .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
      .where(eq(userPermissions.userId, userId)),
  ]);
  if (!user || user.status !== "active") return null;

  return {
    roles: roleRows.map((r) => r.slug),
    permissions: [...new Set([...permRows.map((p) => p.slug), ...overrideRows.map((p) => p.slug)])],
  };
}

/**
 * Remembers each person's access for a short while, in this process. The
 * session cookie cannot: pages may only read cookies, so a re-synced token was
 * thrown away and every later page, link preview and proxy check asked the
 * database again. On globalThis because the proxy and the pages are separate
 * bundles in one process.
 */
const KEEP_MS = 30_000;
const store = globalThis as unknown as { __hamidUserAccess?: Map<number, { at: number; access: Promise<UserAccess | null> }> };
const cache = (store.__hamidUserAccess ??= new Map());

export function getUserAccess(userId: number): Promise<UserAccess | null> {
  const now = Date.now();
  const hit = cache.get(userId);
  if (hit && now - hit.at < KEEP_MS) return hit.access;

  if (cache.size > 500) for (const [id, entry] of cache) if (now - entry.at >= KEEP_MS) cache.delete(id);
  const access = loadUserAccess(userId);
  cache.set(userId, { at: now, access });
  // A failed read must not be remembered.
  access.catch(() => {
    if (cache.get(userId)?.access === access) cache.delete(userId);
  });
  return access;
}

/** Call after changing anyone's role, permissions or status, so it applies at once. */
export function forgetUserAccess(): void {
  cache.clear();
}
