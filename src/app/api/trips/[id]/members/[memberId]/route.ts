import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { tripMembers, trips, users } from "@/lib/db/schema";
import { assertAdmin, getTripAccess } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { ApiError, handle, json, parseBody } from "@/lib/api";
import { memberActionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> },
) {
  return handle(async () => {
    const { id, memberId } = await params;
    const access = await getTripAccess(id);
    const data = await parseBody(request, memberActionSchema);

    const [target] = await db
      .select({
        id: tripMembers.id,
        userId: tripMembers.userId,
        role: tripMembers.role,
        leftAt: tripMembers.leftAt,
        name: users.name,
      })
      .from(tripMembers)
      .innerJoin(users, eq(users.id, tripMembers.userId))
      .where(and(eq(tripMembers.id, memberId), eq(tripMembers.tripId, id)))
      .limit(1);

    if (!target) throw new ApiError(404, "Member not found");

    const isSelf = target.id === access.member.id;
    if (data.action === "leave" && !isSelf) {
      throw new ApiError(403, "You can only leave on your own behalf");
    }
    if (data.action !== "leave" || !isSelf) {
      assertAdmin(access);
    }

    const adminRows = await db
      .select({ id: tripMembers.id })
      .from(tripMembers)
      .where(and(eq(tripMembers.tripId, id), eq(tripMembers.role, "admin")));

    const removingAdmin =
      target.role === "admin" &&
      ["leave", "mark-left", "demote"].includes(data.action) &&
      adminRows.length <= 1;

    if (removingAdmin) {
      throw new ApiError(400, "At least one admin must remain on the trip");
    }

    const now = new Date();
    const values: Record<string, unknown> = {};
    let message = "";

    switch (data.action) {
      case "leave":
      case "mark-left":
        values.leftAt = now;
        message = `${target.name} left the trip`;
        break;
      case "mark-active":
        values.leftAt = null;
        message = `${target.name} was marked active again`;
        break;
      case "promote":
        values.role = "admin";
        message = `${target.name} is now an admin`;
        break;
      case "demote":
        values.role = "member";
        message = `${target.name} is now a member`;
        break;
    }

    if (Object.keys(values).length === 0) throw new ApiError(400, "Nothing to update");

    await db
      .update(tripMembers)
      .set(values)
      .where(eq(tripMembers.id, memberId));
    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, id));

    await logActivity(id, access.user, `member-${data.action}`, message);

    return json({ ok: true });
  });
}
