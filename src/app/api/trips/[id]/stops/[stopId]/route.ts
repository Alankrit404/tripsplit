import { and, eq, gt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { legs, stops, trips } from "@/lib/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { stopUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; stopId: string }> },
) {
  return handle(async () => {
    const { id, stopId } = await params;
    const access = await getTripAccess(id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, stopUpdateSchema);

    const [existing] = await db
      .select()
      .from(stops)
      .where(and(eq(stops.id, stopId), eq(stops.tripId, id)))
      .limit(1);
    if (!existing) throw new ApiError(404, "Stop not found");

    const values: Record<string, unknown> = {};
    if (data.name !== undefined) values.name = data.name;
    if (data.lat !== undefined) values.lat = data.lat;
    if (data.lng !== undefined) values.lng = data.lng;
    if (data.arriveAt !== undefined) values.arriveAt = data.arriveAt ? new Date(data.arriveAt) : null;
    if (data.departAt !== undefined) values.departAt = data.departAt ? new Date(data.departAt) : null;
    if (data.notes !== undefined) values.notes = data.notes;

    if (Object.keys(values).length === 0) {
      throw new ApiError(400, "Nothing to update");
    }

    await db
      .update(stops)
      .set(values)
      .where(and(eq(stops.id, stopId), eq(stops.tripId, id)));

    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, id));

    if (data.name && data.name !== existing.name) {
      await logActivity(
        id,
        access.user,
        "stop-updated",
        `${access.user.name} renamed ${existing.name} to ${data.name}`,
      );
    }

    return json({ ok: true });
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; stopId: string }> },
) {
  return handle(async () => {
    const { id, stopId } = await params;
    const access = await getTripAccess(id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const removedName = await db.transaction(async (tx) => {
      await tx.select({ id: trips.id }).from(trips).where(eq(trips.id, id)).for("update");

      const existing = await tx
        .select()
        .from(stops)
        .where(eq(stops.tripId, id))
        .orderBy(stops.position);

      if (existing.length <= 2) {
        throw new ApiError(400, "A route needs at least two stops");
      }

      const target = existing.find((stop) => stop.id === stopId);
      if (!target) throw new ApiError(404, "Stop not found");

      const previous = existing.find((stop) => stop.position === target.position - 1);
      const next = existing.find((stop) => stop.position === target.position + 1);

      if (previous && next) {
        const [previousLeg] = await tx
          .select()
          .from(legs)
          .where(eq(legs.fromStopId, previous.id))
          .limit(1);
        if (previousLeg) {
          await tx
            .update(legs)
            .set({ toStopId: next.id })
            .where(eq(legs.id, previousLeg.id));
        } else {
          await tx.insert(legs).values({
            tripId: id,
            fromStopId: previous.id,
            toStopId: next.id,
            mode: "car",
          });
        }
      }

      await tx
        .delete(legs)
        .where(
          and(
            eq(legs.tripId, id),
            or(eq(legs.fromStopId, stopId), eq(legs.toStopId, stopId)),
          ),
        );

      await tx.delete(stops).where(and(eq(stops.id, stopId), eq(stops.tripId, id)));

      await tx
        .update(stops)
        .set({ position: sql`${stops.position} - 1` })
        .where(and(eq(stops.tripId, id), gt(stops.position, target.position)));

      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, id));

      return target.name;
    });

    await logActivity(id, access.user, "stop-removed", `${access.user.name} removed ${removedName} from the route`);

    return json({ ok: true });
  });
}
