import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tripMembers, trips, users } from "@/lib/db/schema";
import { createSession, getCurrentUser, pickAvatarColor } from "@/lib/auth";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { joinSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handle(async () => {
    const data = await parseBody(request, joinSchema);
    const code = data.code.trim().toUpperCase();

    const [trip] = await db
      .select()
      .from(trips)
      .where(eq(trips.joinCode, code))
      .limit(1);

    if (!trip) throw new ApiError(404, "We couldn't find a trip with that code");
    if (trip.status === "closed") {
      throw new ApiError(400, "This trip is closed to new members");
    }

    let user = await getCurrentUser();
    let isNewUser = false;

    if (!user) {
      if (!data.name) throw new ApiError(400, "Tell us your name so the group knows who joined");
      const [created] = await db
        .insert(users)
        .values({
          name: data.name,
          isGuest: true,
          avatarColor: pickAvatarColor(`${data.name}-${Date.now()}`),
        })
        .returning();
      user = created;
      isNewUser = true;
    }

    const [existing] = await db
      .select({ id: tripMembers.id })
      .from(tripMembers)
      .where(
        sql`${tripMembers.tripId} = ${trip.id} and ${tripMembers.userId} = ${user.id}`,
      )
      .limit(1);

    if (!existing) {
      await db.insert(tripMembers).values({
        tripId: trip.id,
        userId: user.id,
        role: "member",
        joinedAt: new Date(),
      });

      await db
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, trip.id));

      await logActivity(
        trip.id,
        user,
        "member-joined",
        `${user.name} joined the trip`,
      );
    }

    await createSession(user.id);

    return json({ ok: true, tripId: trip.id, isNewUser });
  });
}
