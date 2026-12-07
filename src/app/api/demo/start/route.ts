import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tripMembers, trips, users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";
import { ApiError, handle, json } from "@/lib/api";
import { DEMO_JOIN_CODE } from "@/lib/demo";

export const dynamic = "force-dynamic";

export async function POST() {
  return handle(async () => {
    const [trip] = await db
      .select()
      .from(trips)
      .where(eq(trips.joinCode, DEMO_JOIN_CODE))
      .limit(1);

    if (!trip) {
      throw new ApiError(404, "The demo trip is not seeded yet. Run the seed script.");
    }

    const [admin] = await db
      .select({ userId: tripMembers.userId })
      .from(tripMembers)
      .innerJoin(users, eq(users.id, tripMembers.userId))
      .where(
        and(
          eq(tripMembers.tripId, trip.id),
          eq(tripMembers.role, "admin"),
          eq(users.isDemo, true),
        ),
      )
      .limit(1);

    if (!admin) throw new ApiError(404, "The demo admin account is missing");

    await createSession(admin.userId);
    return json({ ok: true, tripId: trip.id });
  });
}
