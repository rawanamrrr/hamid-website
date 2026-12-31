/** Runs once when the server starts, so the first visitor does not wait for the database connections to open. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { keepDatabaseWarm } = await import("@hamid/db");
  keepDatabaseWarm();
}
