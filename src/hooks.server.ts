import type { Handle } from "@sveltejs/kit";

/**
 * Baseline security headers. The app has no framing, camera or microphone
 * features, so deny them by default. HSTS is ignored over plain HTTP.
 */
const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(self), payment=(self)",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
};

/**
 * Small fixed-window limiter for expensive or credential-handling endpoints.
 * Vercel may run several instances, so this is defence in depth rather than a
 * global quota; it still blunts brute-force and accidental request storms.
 */
type Rule = { key: string; limit: number; windowMs: number };

function ruleFor(pathname: string): Rule | null {
  if (pathname === "/api/auth/login") {
    return { key: "login", limit: 10, windowMs: 60_000 };
  }
  if (pathname === "/api/auth/signup") {
    return { key: "signup", limit: 5, windowMs: 10 * 60_000 };
  }
  if (/^\/api\/trips\/[^/]+\/assistant$/.test(pathname)) {
    return { key: "assistant", limit: 20, windowMs: 60_000 };
  }
  return null;
}

const buckets = new Map<string, { count: number; resetAt: number }>();

/** Returns seconds until the next attempt is allowed, or 0 if allowed. */
function consume(key: string, rule: Rule, now = Date.now()): number {
  if (buckets.size > 5_000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + rule.windowMs });
    return 0;
  }
  if (bucket.count >= rule.limit) {
    return Math.max(1, Math.ceil((bucket.resetAt - now) / 1_000));
  }
  bucket.count += 1;
  return 0;
}

export const handle: Handle = async ({ event, resolve }) => {
  const rule = ruleFor(event.url.pathname);
  if (rule && event.request.method === "POST") {
    const retryAfter = consume(`${rule.key}:${event.getClientAddress()}`, rule);
    if (retryAfter > 0) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again shortly." }),
        {
          status: 429,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
            "retry-after": String(retryAfter),
            ...SECURITY_HEADERS,
          },
        },
      );
    }
  }

  const response = await resolve(event);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }
  return response;
};
