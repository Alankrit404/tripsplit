import dns from "node:dns";

let installed = false;

/**
 * Some local networks refuse DNS queries for *.neon.tech while public
 * resolvers answer them. This keeps local development working; it is only
 * active when LOCAL_DNS_FIX=1 (set in .env.local, never in production).
 */
export function installLocalDnsFix(): void {
  if (installed || process.env.LOCAL_DNS_FIX !== "1") return;
  installed = true;

  const resolver = new dns.Resolver();
  resolver.setServers(["8.8.8.8", "1.1.1.1"]);
  const original = dns.lookup.bind(dns);

  const patched = function patchedLookup(
    hostname: string,
    options: dns.LookupOptions | dns.LookupAllOptions | ((...args: unknown[]) => void),
    callback?: (...args: unknown[]) => void,
  ) {
    let opts: dns.LookupOptions | dns.LookupAllOptions = {};
    let done = callback;
    if (typeof options === "function") {
      done = options as (...args: unknown[]) => void;
    } else if (options) {
      opts = options;
    }
    if (!done) return;
    if (typeof hostname === "string" && hostname.endsWith(".neon.tech")) {
      resolver.resolve4(hostname, (error, addresses) => {
        if (error || !addresses?.length) {
          // Fall back to the system resolver.
          (original as unknown as (...a: unknown[]) => void)(hostname, opts, done);
          return;
        }
        if ((opts as dns.LookupAllOptions).all) {
          done(null, addresses.map((address) => ({ address, family: 4 })));
        } else {
          done(null, addresses[0], 4);
        }
      });
      return;
    }
    (original as unknown as (...a: unknown[]) => void)(hostname, opts, done);
  };

  dns.lookup = patched as unknown as typeof dns.lookup;
}
