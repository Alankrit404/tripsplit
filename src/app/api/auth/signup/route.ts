import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession, pickAvatarColor } from "@/lib/auth";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  return handle(async () => {
    const data = await parseBody(request, signupSchema);

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);
    if (existing) {
      throw new ApiError(409, "An account with this email already exists. Try signing in.");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const [user] = await db
      .insert(users)
      .values({
        name: data.name,
        email: data.email,
        passwordHash,
        avatarColor: pickAvatarColor(data.email),
      })
      .returning();

    await createSession(user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
}
