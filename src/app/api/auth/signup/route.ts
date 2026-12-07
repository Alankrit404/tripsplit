import bcrypt from "bcryptjs";
import { and, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type User } from "@/lib/db/schema";
import { createSession, pickAvatarColor } from "@/lib/auth";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { isUniqueViolation } from "@/lib/db/errors";
import { loginKey } from "@/lib/names";
import { signupSchema } from "@/lib/validation";

const nameTaken = "That name is already taken. Try another name or sign in.";

export async function POST(request: Request) {
  return handle(async () => {
    const data = await parseBody(request, signupSchema);

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          isNotNull(users.passwordHash),
          sql`lower(regexp_replace(btrim(${users.name}), '\\s+', ' ', 'g')) = ${loginKey(data.name)}`,
        ),
      )
      .limit(1);
    if (existing) throw new ApiError(409, nameTaken);

    const passwordHash = await bcrypt.hash(data.password, 10);

    let user: User;
    try {
      [user] = await db
        .insert(users)
        .values({
          name: data.name,
          passwordHash,
          avatarColor: pickAvatarColor(loginKey(data.name)),
        })
        .returning();
    } catch (error) {
      if (isUniqueViolation(error)) throw new ApiError(409, nameTaken);
      throw error;
    }

    await createSession(user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
}
