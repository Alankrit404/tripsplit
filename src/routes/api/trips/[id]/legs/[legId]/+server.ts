import { and, eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { legs, stops, trips } from "$lib/server/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { legUpdateSchema } from "$lib/validation";
import { MODE_META } from "$lib/types";

export const PATCH: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, legUpdateSchema);

    const [leg] = await db
      .select()
      .from(legs)
      .where(and(eq(legs.id, params.legId), eq(legs.tripId, params.id)))
      .limit(1);
    if (!leg) throw new ApiError(404, "Journey not found");

    const values: Record<string, unknown> = {};
    if (data.mode !== undefined) values.mode = data.mode;
    if (data.distanceKm !== undefined) values.distanceKm = data.distanceKm;
    if (data.durationMin !== undefined) values.durationMin = data.durationMin;
    if (data.estCostMinor !== undefined) values.estCostMinor = data.estCostMinor;

    if (Object.keys(values).length === 0) throw new ApiError(400, "Nothing to update");

    await db.update(legs).set(values).where(eq(legs.id, params.legId));
    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, params.id));

    if (data.mode && data.mode !== leg.mode) {
      const [fromStop] = await db
        .select({ name: stops.name })
        .from(stops)
        .where(eq(stops.id, leg.fromStopId))
        .limit(1);
      const [toStop] = await db
        .select({ name: stops.name })
        .from(stops)
        .where(eq(stops.id, leg.toStopId))
        .limit(1);
      await logActivity(
        params.id,
        access.user,
        "leg-updated",
        `${access.user.name} set ${fromStop?.name ?? "the stop"} → ${toStop?.name ?? "the next stop"} to ${MODE_META[data.mode].label}`,
      );
    }

    return json({ ok: true });
  });
