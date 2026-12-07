import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { trips } from "@/lib/db/schema";
import { getTripAccess, assertAdmin } from "@/lib/access";
import { bumpVersion, logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { buildTripState } from "@/lib/state";
import { tripUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const { id } = await params;
    const access = await getTripAccess(id);
    const state = await buildTripState(access);
    return json(state);
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const { id } = await params;
    const access = await getTripAccess(id);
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
      .where(eq(trips.id, id));

    await bumpVersion(id);
    await logActivity(id, access.user, "trip-updated", `${access.user.name} updated the trip details`);

    return json({ ok: true });
  });
}
