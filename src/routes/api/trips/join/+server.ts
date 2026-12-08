import { eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { tripMembers, trips, users } from "$lib/server/db/schema";
import { createSession, getCurrentUser, pickAvatarColor } from "$lib/server/auth";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { logActivity } from "$lib/server/activity";
import { joinSchema } from "$lib/validation";

export const POST: RequestHandler = ({ request, cookies }) =>
  handle(async () => {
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

    let user = await getCurrentUser(cookies);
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
      .select({ id: tripMembers.id, leftAt: tripMembers.leftAt, removedAt: tripMembers.removedAt })
      .from(tripMembers)
      .where(sql`${tripMembers.tripId} = ${trip.id} and ${tripMembers.userId} = ${user.id}`)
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

      await logActivity(trip.id, user, "member-joined", `${user.name} joined the trip`);
    } else if (existing.removedAt) {
      // Removed by an admin: rejoining needs the admin, not the code.
      throw new ApiError(
        403,
        "You were removed from this trip. Ask an admin to add you back.",
      );
    } else if (existing.leftAt) {
      // Left on their own terms: the code brings them straight back,
      // charged only from the moment they rejoin.
      await db
        .update(tripMembers)
        .set({ leftAt: null, joinedAt: new Date() })
        .where(eq(tripMembers.id, existing.id));

      await db
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, trip.id));

      await logActivity(trip.id, user, "member-rejoined", `${user.name} rejoined the trip`);
    }

    await createSession(cookies, user.id);

    return json({ ok: true, tripId: trip.id, isNewUser });
  });
