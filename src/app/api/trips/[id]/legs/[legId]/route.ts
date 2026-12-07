import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { legs, stops, trips } from "@/lib/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { legUpdateSchema } from "@/lib/validation";
import { MODE_META } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; legId: string }> },
) {
  return handle(async () => {
    const { id, legId } = await params;
    const access = await getTripAccess(id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, legUpdateSchema);

    const [leg] = await db
      .select()
      .from(legs)
      .where(and(eq(legs.id, legId), eq(legs.tripId, id)))
      .limit(1);
    if (!leg) throw new ApiError(404, "Journey not found");

    const values: Record<string, unknown> = {};
    if (data.mode !== undefined) values.mode = data.mode;
    if (data.distanceKm !== undefined) values.distanceKm = data.distanceKm;
    if (data.durationMin !== undefined) values.durationMin = data.durationMin;
    if (data.estCostMinor !== undefined) values.estCostMinor = data.estCostMinor;

    if (Object.keys(values).length === 0) throw new ApiError(400, "Nothing to update");

    await db.update(legs).set(values).where(eq(legs.id, legId));
    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, id));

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
        id,
        access.user,
        "leg-updated",
        `${access.user.name} set ${fromStop?.name ?? "the stop"} → ${toStop?.name ?? "the next stop"} to ${MODE_META[data.mode].label}`,
      );
    }

    return json({ ok: true });
  });
}
