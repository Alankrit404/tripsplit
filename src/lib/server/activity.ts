import { eq, sql } from "drizzle-orm";
import { db } from "$lib/server/db";
import { activity, trips } from "$lib/server/db/schema";

export async function logActivity(
  tripId: string,
  actor: { id: string; name: string },
  type: string,
  message: string,
): Promise<void> {
  await db.insert(activity).values({
    tripId,
    actorUserId: actor.id,
    actorName: actor.name,
    type,
    message,
  });
}

export async function bumpVersion(tripId: string): Promise<number> {
  const [updated] = await db
    .update(trips)
    .set({ version: sql`${trips.version} + 1` })
    .where(eq(trips.id, tripId))
    .returning({ version: trips.version });
  return updated?.version ?? 0;
}
