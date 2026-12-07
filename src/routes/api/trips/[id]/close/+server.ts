import { eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { trips } from "$lib/server/db/schema";
import { assertAdmin, getTripAccess } from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { handle, json, parseBody } from "$lib/server/api";
import { closeTripSchema } from "$lib/validation";

export const POST: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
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
      .where(eq(trips.id, params.id));

    await logActivity(
      params.id,
      access.user,
      data.closed ? "trip-closed" : "trip-reopened",
      data.closed
        ? `${access.user.name} closed the trip and generated the final report`
        : `${access.user.name} reopened the trip`,
    );

    return json({ ok: true, status: nextStatus });
  });
