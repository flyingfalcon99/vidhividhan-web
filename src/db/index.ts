import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

const globalForDb = globalThis as unknown as {
  vvPool?: Pool;
  vvDb?: NodePgDatabase<typeof schema>;
};

export function getPool(): Pool {
  if (globalForDb.vvPool) return globalForDb.vvPool;

  const { DATABASE_URL } = getEnv();
  if (!DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not configured. Set your Neon or PostgreSQL connection string in .env.local."
    );
  }

  const requiresSsl =
    DATABASE_URL.includes("neon.tech") || DATABASE_URL.includes("sslmode=require");

  // Avoid pg-connection-string's sslmode=require deprecation warning while keeping verified TLS
  const normalizedUrl =
    DATABASE_URL.includes("neon.tech") && DATABASE_URL.includes("sslmode=require")
      ? DATABASE_URL.replace("sslmode=require", "sslmode=verify-full")
      : DATABASE_URL;

  globalForDb.vvPool = new Pool({
    connectionString: normalizedUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: requiresSsl ? { rejectUnauthorized: true } : undefined,
  });

  return globalForDb.vvPool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (globalForDb.vvDb) return globalForDb.vvDb;
  globalForDb.vvDb = drizzle(getPool(), { schema });
  return globalForDb.vvDb;
}
