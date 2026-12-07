import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { payments, tripMembers, trips, users } from "@/lib/db/schema";
import { assertActiveMember, assertTripOpen, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { formatMoney, parseAmountToMinor } from "@/lib/money";
import { paymentSchema } from "@/lib/validation";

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
          eq(tripMembers.tripId, id),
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
        tripId: id,
        fromMemberId: data.fromMemberId,
        toMemberId: data.toMemberId,
        amountMinor,
        createdByUserId: access.user.id,
      })
      .returning();

    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, id));

    await logActivity(
      id,
      access.user,
      "payment-recorded",
      `${from?.name ?? "Someone"} paid ${to?.name ?? "someone"} ${formatMoney(amountMinor, access.trip.currency)}`,
    );

    return json({ ok: true, paymentId: created.id });
  });
}
