import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tripMembers, users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { demoLoginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  return handle(async () => {
    const data = await parseBody(request, demoLoginSchema);

    const [row] = await db
      .select({
        user: users,
        tripId: tripMembers.tripId,
        leftAt: tripMembers.leftAt,
      })
      .from(tripMembers)
      .innerJoin(users, eq(users.id, tripMembers.userId))
      .where(eq(tripMembers.id, data.memberId))
      .limit(1);

    if (!row || !row.user.isDemo) {
      throw new ApiError(404, "That demo account is not available");
    }
    if (row.leftAt) {
      throw new ApiError(403, "That demo member has left the trip");
    }

    await createSession(row.user.id);
    return json({ ok: true, tripId: row.tripId });
  });
}
