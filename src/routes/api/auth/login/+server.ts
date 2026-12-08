import bcrypt from "bcryptjs";
import { and, isNotNull, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { users } from "$lib/server/db/schema";
import { createSession } from "$lib/server/auth";
import { ApiError, handle, json } from "$lib/server/api";
import { loginKey } from "$lib/names";
import { loginSchema } from "$lib/validation";

const LOGIN_ERROR = "Username or password is incorrect";

// Compared even when the username is unknown, so response time does not reveal
// whether an account exists.
const DUMMY_HASH = "$2b$10$J0PHyoPHhxeqhuEPwO1feeHL1kv0bt0eUjsYtOw3GgzoiTmn9ZzCa";

export const POST: RequestHandler = ({ request, cookies }) =>
  handle(async () => {
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      throw new ApiError(401, LOGIN_ERROR);
    }
    const { username, password } = parsed.data;

    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          isNotNull(users.passwordHash),
          sql`lower(regexp_replace(btrim(${users.username}), '\\s+', ' ', 'g')) = ${loginKey(username)}`,
        ),
      )
      .limit(1);

    if (!user?.passwordHash) {
      await bcrypt.compare(password, DUMMY_HASH);
      throw new ApiError(401, LOGIN_ERROR);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, LOGIN_ERROR);
    }

    await createSession(cookies, user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
