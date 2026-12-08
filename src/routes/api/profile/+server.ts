import { eq } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { users } from "$lib/server/db/schema";
import { getCurrentUser } from "$lib/server/auth";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { profileUpdateSchema } from "$lib/validation";

export const GET: RequestHandler = ({ cookies }) =>
  handle(async () => {
    const user = await getCurrentUser(cookies);
    if (!user) throw new ApiError(401, "Please sign in to continue");

    return json({
      name: user.name,
      username: user.username,
      email: user.email,
      upiId: user.upiId,
      isGuest: user.isGuest,
    });
  });

export const PATCH: RequestHandler = ({ request, cookies }) =>
  handle(async () => {
    const user = await getCurrentUser(cookies);
    if (!user) throw new ApiError(401, "Please sign in to continue");

    const data = await parseBody(request, profileUpdateSchema);
    const [updated] = await db
      .update(users)
      .set({ upiId: data.upiId })
      .where(eq(users.id, user.id))
      .returning({ upiId: users.upiId });

    return json({ ok: true, upiId: updated?.upiId ?? null });
  });
