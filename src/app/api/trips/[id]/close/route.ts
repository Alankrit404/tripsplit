import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { trips } from "@/lib/db/schema";
import { assertAdmin, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { handle, json, parseBody } from "@/lib/api";
import { closeTripSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const { id } = await params;
    const access = await getTripAccess(id);
    assertAdmin(access);

    const data = await parseBody(request, closeTripSchema);
    const nextStatus = data.closed ? "closed" : "active";

    if (access.trip.status === nextStatus) {
      return json({ ok: true, status: nextStatus });
    }

    await db
      .update(trips)
      .set({
        status: nextStatus,
        closedAt: data.closed ? new Date() : null,
        version: sql`${trips.version} + 1`,
      })
      .where(eq(trips.id, id));

    await logActivity(
      id,
      access.user,
      data.closed ? "trip-closed" : "trip-reopened",
      data.closed
        ? `${access.user.name} closed the trip and generated the final report`
        : `${access.user.name} reopened the trip`,
    );

    return json({ ok: true, status: nextStatus });
  });
}
