import dns from "node:dns";

const resolver = new dns.Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1"]);
const original = dns.lookup.bind(dns);

// @ts-expect-error local test shim
dns.lookup = function patched(hostname, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  if (typeof hostname === "string" && hostname.endsWith(".neon.tech")) {
    resolver.resolve4(hostname, (error, addresses) => {
      if (error || !addresses?.length) return original(hostname, options, callback);
      if (options?.all) return callback(null, addresses.map((address) => ({ address, family: 4 })));
      return callback(null, addresses[0], 4);
    });
    return;
  }
  return original(hostname, options, callback);
};

const postgres = (await import("postgres")).default;
const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
try {
  const rows = await sql`select current_database() as db, now() as now`;
  console.log("DB OK:", rows[0].db, rows[0].now);
} catch (error) {
  console.error("DB FAIL:", error.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
