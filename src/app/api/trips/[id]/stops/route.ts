import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { legs, stops, trips } from "@/lib/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { handle, json, parseBody } from "@/lib/api";
import { stopCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const { id } = await params;
    const access = await getTripAccess(id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, stopCreateSchema);

    const stopId = await db.transaction(async (tx) => {
      await tx.select({ id: trips.id }).from(trips).where(eq(trips.id, id)).for("update");

      const existing = await tx
        .select()
        .from(stops)
        .where(eq(stops.tripId, id))
        .orderBy(asc(stops.position));

      const position = Math.max(
        0,
        Math.min(data.position ?? existing.length, existing.length),
      );
      const previous = position > 0 ? existing[position - 1] : null;
      const next = position < existing.length ? existing[position] : null;

      if (position < existing.length) {
        await tx
          .update(stops)
          .set({ position: sql`${stops.position} + 1` })
          .where(and(eq(stops.tripId, id), gte(stops.position, position)));
      }

      const [created] = await tx
        .insert(stops)
        .values({
          tripId: id,
          position,
          name: data.name,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
          arriveAt: data.arriveAt ? new Date(data.arriveAt) : null,
          departAt: data.departAt ? new Date(data.departAt) : null,
          notes: data.notes ?? null,
        })
        .returning();

      if (previous) {
        const [previousLeg] = await tx
          .select()
          .from(legs)
          .where(eq(legs.fromStopId, previous.id))
          .limit(1);

        if (previousLeg) {
          await tx
            .update(legs)
            .set({ toStopId: created.id })
            .where(eq(legs.id, previousLeg.id));

          if (next) {
            await tx.insert(legs).values({
              tripId: id,
              fromStopId: created.id,
              toStopId: next.id,
              mode: previousLeg.mode,
            });
          }
        } else {
          await tx.insert(legs).values({
            tripId: id,
            fromStopId: previous.id,
            toStopId: created.id,
            mode: "car",
          });
          if (next) {
            await tx.insert(legs).values({
              tripId: id,
              fromStopId: created.id,
              toStopId: next.id,
              mode: "car",
            });
          }
        }
      } else if (next) {
        await tx.insert(legs).values({
          tripId: id,
          fromStopId: created.id,
          toStopId: next.id,
          mode: "car",
        });
      }

      await tx
        .update(trips)
        .set({ version: sql`${trips.version} + 1` })
        .where(eq(trips.id, id));

      return created.id;
    });

    await logActivity(id, access.user, "stop-added", `${access.user.name} added ${data.name} to the route`);

    return json({ ok: true, stopId });
  });
}
