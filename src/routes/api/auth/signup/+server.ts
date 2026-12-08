import bcrypt from "bcryptjs";
import { and, isNotNull, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { users, type User } from "$lib/server/db/schema";
import { createSession, pickAvatarColor } from "$lib/server/auth";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { isUniqueViolation } from "$lib/server/db/errors";
import { loginKey } from "$lib/names";
import { signupSchema } from "$lib/validation";

const usernameTaken = "That username is already taken. Try another one.";

export const POST: RequestHandler = ({ request, cookies }) =>
  handle(async () => {
    const data = await parseBody(request, signupSchema);

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          isNotNull(users.passwordHash),
          sql`lower(regexp_replace(btrim(${users.username}), '\\s+', ' ', 'g')) = ${loginKey(data.username)}`,
        ),
      )
      .limit(1);
    if (existing) throw new ApiError(409, usernameTaken);

    const passwordHash = await bcrypt.hash(data.password, 10);

    let user: User;
    try {
      [user] = await db
        .insert(users)
        .values({
          name: data.name,
          username: data.username,
          passwordHash,
          avatarColor: pickAvatarColor(loginKey(data.username)),
        })
        .returning();
    } catch (error) {
      if (isUniqueViolation(error)) throw new ApiError(409, usernameTaken);
      throw error;
    }

    await createSession(cookies, user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
