import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "$env/dynamic/private";
import dns from "node:dns";
import * as schema from "./schema";

const connectionString = env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
}

// Some local networks cannot resolve *.neon.tech hostnames via the system
// resolver. Resolve to an IP address using public DNS so the postgres client
// connects directly without DNS lookups.
function resolve4(hostname: string): Promise<string[]> {
  const resolver = new dns.Resolver();
  resolver.setServers(["8.8.8.8", "1.1.1.1"]);
  return new Promise((resolve, reject) => {
    resolver.resolve4(hostname, (err, addresses) => {
      if (err) reject(err);
      else resolve(addresses);
    });
  });
}

async function resolveNeonHost(url: string): Promise<string> {
  const match = url.match(/@([^/]+)\//);
  if (!match) return url;
  const hostname = match[1];
  if (!hostname.endsWith(".neon.tech")) return url;
  try {
    const addresses = await resolve4(hostname);
    if (addresses.length > 0) {
      // Neon requires SNI; when connecting via IP we must pass the endpoint ID
      // (first part of the hostname) as a query parameter.
      const endpointId = hostname.split(".")[0];
      const sep = url.includes("?") ? "&" : "?";
      return url
        .replace(`@${hostname}/`, `@${addresses[0]}/`)
        .replace(/(\?|&)sslmode=require/, `$1sslmode=require`)
        .replace(/\?$/, "") + `${sep}options=endpoint%3D${endpointId}`;
    }
  } catch {
    // fall through to original URL
  }
  return url;
}

const url = await resolveNeonHost(connectionString).then((u) =>
  u.replace("&channel_binding=require", "").replace("channel_binding=require&", "")
);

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
