import type { Cookies } from "@sveltejs/kit";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { env } from "$env/dynamic/private";
import { db } from "$lib/server/db";
import { users, type User } from "$lib/server/db/schema";

export const SESSION_COOKIE = "tripsplit_session";
const SESSION_DAYS = 30;

// The options used to delete a cookie must match the ones used to set it.
// SvelteKit otherwise defaults the deletion cookie to `Secure` on any
// non-localhost host, which browsers reject over plain HTTP (for example when
// testing the dev server from a phone over the LAN).
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

function secretKey(): Uint8Array {
  const secret = env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export async function createSession(cookies: Cookies, userId: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());

  cookies.set(SESSION_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function destroySession(cookies: Cookies): Promise<void> {
  cookies.delete(SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
}

export async function getSessionUserId(cookies: Cookies): Promise<string | null> {
  try {
    const token = cookies.get(SESSION_COOKIE);
    if (!token) return null;
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function getCurrentUser(cookies: Cookies): Promise<User | null> {
  const userId = await getSessionUserId(cookies);
  if (!userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user ?? null;
}

export const AVATAR_COLORS = [
  "teal",
  "coral",
  "amber",
  "indigo",
  "emerald",
  "sky",
  "rose",
  "violet",
] as const;

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
