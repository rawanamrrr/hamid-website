import "./env";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __hamidDbPoolV5: mysql.Pool | undefined;
}

// mysql2 pools don't open a socket until the first query, so it's safe to
// create one even with a placeholder URL. Deliberately NOT throwing here:
// build tooling (e.g. `next build` collecting route metadata) imports route
// modules — which transitively import this file — without ever running a
// query, so an eager throw on a missing DATABASE_URL would break the build
// itself rather than surfacing at actual request time, where it belongs.
function createPool() {
  const url = process.env.DATABASE_URL;
  if (!url && process.env.NODE_ENV !== "test") {
    console.warn("DATABASE_URL is not set — using a placeholder. Copy .env.example to .env and configure it before making real requests.");
  }
  // Tuned for the site4now shared-hosting MySQL, which enforces
  // wait_timeout=30s and max_user_connections=20: any connection idle longer
  // than 30s is killed server-side, and a pool that keeps many idle sockets
  // around hands out dead ones — the source of the intermittent "Failed
  // query" errors. connectionLimit:10 (tried previously to give headroom for
  // the homepage's several parallel queries) ended up holding too many
  // connections against the host's tight 20-connection cap, so this was
  // pulled down to connectionLimit:2 — but that turned out too tight: a
  // single homepage render fires far more than 2 concurrent queries (hero
  // slides, categories, best sellers, store products — several of which do
  // multiple sequential round-trips internally), so most of them piled up
  // waiting for one of 2 connections and started tripping the 12s
  // withDbTimeout race (see db-timeout.ts) — the actual cause of renders,
  // including a plain language switch, appearing to hang. connectionLimit:5
  // gives enough headroom for one dev/prod process's own concurrent queries
  // while still leaving comfortable room under the host's 20-connection cap
  // if something else is sharing it. queueLimit:0 (unbounded) lets excess queries queue for a free connection
  // rather than being rejected outright. maxIdle was 1, but opening a connection
  // takes several round trips (about a second from far away), and nearly every
  // page asks several things at once: keep 4 of the 5, for less than the 30s
  // after which the server drops them.
  const pool = mysql.createPool({
    uri: url ?? "mysql://placeholder:placeholder@localhost:3306/placeholder",
    connectionLimit: 5,
    maxIdle: 4,
    idleTimeout: 20_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    connectTimeout: 8_000,
    queueLimit: 0,
    dateStrings: false,
  });
  // The host's MySQL runs on US Pacific time, while Drizzle reads and writes
  // every timestamp as UTC: dates stamped by the database itself (orders,
  // activity, sign-ups) came back 7-8 hours early. This is queued on each new
  // connection before anything else can use it.
  pool.on("connection", (connection) => {
    (connection as unknown as { query: (sql: string, done: (err: Error | null) => void) => void }).query("SET time_zone = '+00:00'", (err) => {
      if (err) console.error("Could not set the database time zone:", err.message);
    });
  });
  return pool;
}

// Reuse the pool across Next.js hot-reloads in dev. (Key is versioned so a
// config change here takes effect on hot-reload instead of reusing a pool
// built with stale options.)
const pool = globalThis.__hamidDbPoolV5 ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalThis.__hamidDbPoolV5 = pool;
}

export const db = drizzle(pool, { schema, mode: "default" });
export type Database = typeof db;
