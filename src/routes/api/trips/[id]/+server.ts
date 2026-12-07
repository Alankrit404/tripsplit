import { eq } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { trips } from "$lib/server/db/schema";
import { getTripAccess, assertAdmin } from "$lib/server/access";
import { bumpVersion, logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { buildTripState } from "$lib/server/state";
import { tripUpdateSchema } from "$lib/validation";

export const GET: RequestHandler = ({ cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    const state = await buildTripState(access);
    return json(state);
  });

export const PATCH: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertAdmin(access);

    const data = await parseBody(request, tripUpdateSchema);

    const startDate = data.startDate ?? access.trip.startDate;
    const endDate = data.endDate ?? access.trip.endDate;
    if (endDate < startDate) {
      throw new ApiError(400, "The end date must be on or after the start date");
    }

    await db
      .update(trips)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.origin !== undefined ? { origin: data.origin } : {}),
        ...(data.destination !== undefined ? { destination: data.destination } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.endDate !== undefined ? { endDate: data.endDate } : {}),
        ...(data.currency !== undefined ? { currency: data.currency.toUpperCase() } : {}),
      })
      .where(eq(trips.id, params.id));

    await bumpVersion(params.id);
    await logActivity(
      params.id,
      access.user,
      "trip-updated",
      `${access.user.name} updated the trip details`,
    );

    return json({ ok: true });
  });
