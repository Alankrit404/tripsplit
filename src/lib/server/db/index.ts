import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "$env/dynamic/private";
import { installLocalDnsFix } from "../dns-fix";
import * as schema from "./schema";

installLocalDnsFix();

const connectionString = env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
}

// Neon's pooled endpoint runs PgBouncer in transaction mode, which cannot
// support prepared statements. `prepare: false` keeps every query stateless.
const url = connectionString
  .replace("&channel_binding=require", "")
  .replace("channel_binding=require&", "");

const globalForDb = globalThis as unknown as {
  __tripsplitSql?: ReturnType<typeof postgres>;
};

const sql =
  globalForDb.__tripsplitSql ??
  postgres(url, {
    max: 1,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__tripsplitSql = sql;
}

export const db = drizzle(sql, { schema });
export { sql };
