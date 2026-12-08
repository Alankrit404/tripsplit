import type { PageServerLoad } from "./$types";
import { redirect } from "@sveltejs/kit";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "$lib/server/db";
import { tripMembers, trips } from "$lib/server/db/schema";
import { getCurrentUser } from "$lib/server/auth";
import type { TripSummary } from "$lib/types";

export const load: PageServerLoad = async ({ cookies }) => {
  const user = await getCurrentUser(cookies);
  if (!user) redirect(303, "/?next=/dashboard");

  const rows = await db
    .select({
      id: trips.id,
      name: trips.name,
      origin: trips.origin,
      destination: trips.destination,
      startDate: trips.startDate,
      endDate: trips.endDate,
      currency: trips.currency,
      status: trips.status,
      role: tripMembers.role,
      memberCount: sql<number>`(select count(*)::int from trip_members tm where tm.trip_id = ${trips.id})`,
      totalMinor: sql<number>`coalesce((select sum(e.amount_minor)::int from expenses e where e.trip_id = ${trips.id}), 0)`,
    })
    .from(tripMembers)
    .innerJoin(trips, eq(trips.id, tripMembers.tripId))
    .where(eq(tripMembers.userId, user.id))
    .orderBy(desc(trips.startDate));

  const summaries: TripSummary[] = rows.map((row) => ({
    ...row,
    memberCount: Number(row.memberCount ?? 0),
    totalMinor: Number(row.totalMinor ?? 0),
  }));

  return {
    user: { name: user.name, avatarColor: user.avatarColor, upiId: user.upiId },
    summaries,
  };
};
