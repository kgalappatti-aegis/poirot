import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const globalForPool = globalThis as unknown as { pgPool?: Pool };

const connectionString = (process.env.DATABASE_URL ?? "").replace(
  /([?&])sslmode=(require|verify-ca|prefer)(?=&|$)/,
  "$1sslmode=verify-full",
);

const pool = globalForPool.pgPool ?? new Pool({ connectionString });

if (process.env.NODE_ENV !== "production") globalForPool.pgPool = pool;

export const db = drizzle(pool, { schema });
