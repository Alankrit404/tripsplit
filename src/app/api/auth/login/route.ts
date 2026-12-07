import bcrypt from "bcryptjs";
import { and, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";
import { ApiError, handle, json } from "@/lib/api";
import { loginKey } from "@/lib/names";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  return handle(async () => {
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      throw new ApiError(401, "Name or password is incorrect");
    }
    const { name, password } = parsed.data;

    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          isNotNull(users.passwordHash),
          sql`lower(regexp_replace(btrim(${users.name}), '\\s+', ' ', 'g')) = ${loginKey(name)}`,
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

    await createSession(user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
}
