import { and, asc, eq, notInArray } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { legs, stops, trips } from "$lib/server/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { reorderSchema } from "$lib/validation";

export const POST: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, reorderSchema);

    await db.transaction(async (tx) => {
      const [locked] = await tx
        .select()
        .from(trips)
        .where(eq(trips.id, params.id))
        .for("update");
      if (!locked) throw new ApiError(404, "Trip not found");

      if (locked.version !== data.version) {
        throw new ApiError(
          409,
          "Someone else changed the route at the same time. Refresh and try again.",
        );
      }

      const existing = await tx
        .select()
        .from(stops)
        .where(eq(stops.tripId, params.id))
        .orderBy(asc(stops.position));

      const existingIds = new Set(existing.map((stop) => stop.id));
      const providedIds = new Set(data.stopIds);
      if (
        existingIds.size !== providedIds.size ||
        [...existingIds].some((stopId) => !providedIds.has(stopId))
      ) {
        throw new ApiError(400, "The route changed. Refresh and try again.");
      }

      const ordered = data.stopIds.map(
        (stopId) => existing.find((stop) => stop.id === stopId)!,
      );

      for (let index = 0; index < ordered.length; index += 1) {
        await tx
          .update(stops)
          .set({ position: index })
          .where(eq(stops.id, ordered[index].id));
      }

      const existingLegs = await tx
        .select()
        .from(legs)
        .where(eq(legs.tripId, params.id));
      const legByFrom = new Map(existingLegs.map((leg) => [leg.fromStopId, leg]));
      const usedLegIds: string[] = [];

      for (let index = 0; index < ordered.length - 1; index += 1) {
        const from = ordered[index];
        const to = ordered[index + 1];
        const leg = legByFrom.get(from.id);

        if (leg) {
          await tx.update(legs).set({ toStopId: to.id }).where(eq(legs.id, leg.id));
          usedLegIds.push(leg.id);
        } else {
          const [created] = await tx
            .insert(legs)
            .values({
              tripId: params.id,
              fromStopId: from.id,
              toStopId: to.id,
              mode: "car",
            })
            .returning();
          usedLegIds.push(created.id);
        }
      }

      if (usedLegIds.length > 0) {
        await tx
          .delete(legs)
          .where(and(eq(legs.tripId, params.id), notInArray(legs.id, usedLegIds)));
      } else {
        await tx.delete(legs).where(eq(legs.tripId, params.id));
      }

      await tx
        .update(trips)
        .set({ version: locked.version + 1 })
        .where(eq(trips.id, params.id));
    });

    await logActivity(
      params.id,
      access.user,
      "route-reordered",
      `${access.user.name} reordered the route`,
    );

    return json({ ok: true });
  });
