import { desc, eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { activity, legs, stops, tripMembers, trips } from "$lib/server/db/schema";
import { getCurrentUser } from "$lib/server/auth";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { tripCreateSchema } from "$lib/validation";
import { generateJoinCode } from "$lib/utils";
import type { TripSummary } from "$lib/types";

export const GET: RequestHandler = ({ cookies }) =>
  handle(async () => {
    const user = await getCurrentUser(cookies);
    if (!user) throw new ApiError(401, "Please sign in to see your trips");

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
      id: row.id,
      name: row.name,
      origin: row.origin,
      destination: row.destination,
      startDate: row.startDate,
      endDate: row.endDate,
      currency: row.currency,
      status: row.status,
      role: row.role,
      memberCount: Number(row.memberCount ?? 0),
      totalMinor: Number(row.totalMinor ?? 0),
    }));

    return json({ trips: summaries });
  });

export const POST: RequestHandler = ({ request, cookies }) =>
  handle(async () => {
    const user = await getCurrentUser(cookies);
    if (!user) throw new ApiError(401, "Sign in before creating a trip");

    const data = await parseBody(request, tripCreateSchema);
    const joinCode = generateJoinCode();
    const joinedAt = new Date(`${data.startDate}T00:00:00+05:30`);
    const safeJoinedAt = Number.isNaN(joinedAt.getTime()) ? new Date() : joinedAt;

    const tripId = await db.transaction(async (tx) => {
      const [trip] = await tx
        .insert(trips)
        .values({
          name: data.name,
          origin: data.origin,
          destination: data.destination,
          startDate: data.startDate,
          endDate: data.endDate,
          currency: data.currency.toUpperCase(),
          joinCode,
          adminUserId: user.id,
        })
        .returning();

      await tx.insert(tripMembers).values({
        tripId: trip.id,
        userId: user.id,
        role: "admin",
        joinedAt: safeJoinedAt,
      });

      const [originStop] = await tx
        .insert(stops)
        .values({
          tripId: trip.id,
          position: 0,
          name: data.origin,
        })
        .returning();

      const [destinationStop] = await tx
        .insert(stops)
        .values({
          tripId: trip.id,
          position: 1,
          name: data.destination,
        })
        .returning();

      await tx.insert(legs).values({
        tripId: trip.id,
        fromStopId: originStop.id,
        toStopId: destinationStop.id,
        mode: "car",
      });

      await tx.insert(activity).values({
        tripId: trip.id,
        actorUserId: user.id,
        actorName: user.name,
        type: "trip-created",
        message: `${user.name} created ${trip.name}`,
      });

      return trip.id;
    });

    return json({ ok: true, tripId });
  });
