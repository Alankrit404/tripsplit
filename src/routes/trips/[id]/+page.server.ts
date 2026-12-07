import type { PageServerLoad } from "./$types";
import { error, redirect } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { db } from "$lib/server/db";
import { tripMembers, trips } from "$lib/server/db/schema";
import { getCurrentUser } from "$lib/server/auth";
import { buildTripState } from "$lib/server/state";

export const load: PageServerLoad = async ({ cookies, params }) => {
  const user = await getCurrentUser(cookies);
  if (!user) redirect(303, `/login?next=/trips/${params.id}`);

  const [trip] = await db.select().from(trips).where(eq(trips.id, params.id)).limit(1);
  if (!trip) error(404, "Trip not found");

  const [member] = await db
    .select()
    .from(tripMembers)
    .where(and(eq(tripMembers.tripId, trip.id), eq(tripMembers.userId, user.id)))
    .limit(1);

  if (!member) redirect(303, `/join?code=${trip.joinCode}`);

  const state = await buildTripState({
    user,
    trip,
    member,
    isAdmin: member.role === "admin",
  });

  return { state };
};
