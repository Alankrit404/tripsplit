import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  return handle(async () => {
    const data = await parseBody(request, loginSchema);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (!user?.passwordHash) {
      throw new ApiError(401, "Email or password is incorrect");
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "Email or password is incorrect");
    }

    await createSession(user.id);
    return json({ ok: true, user: { id: user.id, name: user.name } });
  });
}
