import bcrypt from "bcryptjs";
import { and, isNotNull, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { users } from "$lib/server/db/schema";
import { createSession } from "$lib/server/auth";
import { ApiError, handle, json } from "$lib/server/api";
import { loginKey } from "$lib/names";
import { loginSchema } from "$lib/validation";

export const POST: RequestHandler = ({ request, cookies }) =>
  handle(async () => {
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      throw new ApiError(401, "Name or password is incorrect");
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
      throw new ApiError(401, "Name or password is incorrect");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "Name or password is incorrect");
    }

    await createSession(cookies, user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
