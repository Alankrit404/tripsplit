import { and, eq, inArray, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { payments, tripMembers, trips, users } from "$lib/server/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { formatMoney, parseAmountToMinor } from "$lib/money";
import { paymentSchema } from "$lib/validation";

export const POST: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertActiveMember(access);
    assertTripOpen(access.trip);

    const data = await parseBody(request, paymentSchema);
    const amountMinor = parseAmountToMinor(data.amount);

    const memberRows = await db
      .select({
        id: tripMembers.id,
        name: users.name,
      })
      .from(tripMembers)
      .innerJoin(users, eq(users.id, tripMembers.userId))
      .where(
        and(
          eq(tripMembers.tripId, params.id),
          inArray(tripMembers.id, [data.fromMemberId, data.toMemberId]),
        ),
      );

    if (memberRows.length !== 2) {
      throw new ApiError(400, "Both people must be part of this trip");
    }

    const from = memberRows.find((member) => member.id === data.fromMemberId);
    const to = memberRows.find((member) => member.id === data.toMemberId);

    const [created] = await db
      .insert(payments)
      .values({
        tripId: params.id,
        fromMemberId: data.fromMemberId,
        toMemberId: data.toMemberId,
        amountMinor,
        createdByUserId: access.user.id,
      })
      .returning();

    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, params.id));

    await logActivity(
      params.id,
      access.user,
      "payment-recorded",
      `${from?.name ?? "Someone"} paid ${to?.name ?? "someone"} ${formatMoney(amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true, paymentId: created.id });
  });
