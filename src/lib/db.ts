import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const globalForPool = globalThis as unknown as { pgPool?: Pool };

const connectionString = (process.env.DATABASE_URL ?? "").replace(
  /([?&])sslmode=(require|verify-ca|prefer)(?=&|$)/,
  "$1sslmode=verify-full",
);

if (!globalForPool.pgPool) {
  try {
    // Hostname only — never credentials. Identifies which DB an environment points at.
    console.log("[db] host:", new URL(connectionString).hostname);
  } catch {
    console.log("[db] host: <unparseable DATABASE_URL>");
  }
}

const pool = globalForPool.pgPool ?? new Pool({ connectionString });

if (process.env.NODE_ENV !== "production") globalForPool.pgPool = pool;

export const db = drizzle(pool, { schema });
