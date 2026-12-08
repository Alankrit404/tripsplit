import { and, eq, sql } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { tripMembers, trips, users } from "$lib/server/db/schema";
import { assertAdmin, getTripAccess } from "$lib/server/access";
import { logActivity } from "$lib/server/activity";
import { ApiError, handle, json, parseBody } from "$lib/server/api";
import { memberActionSchema } from "$lib/validation";

export const PATCH: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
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
      .where(and(eq(tripMembers.id, params.memberId), eq(tripMembers.tripId, params.id)))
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
      .where(and(eq(tripMembers.tripId, params.id), eq(tripMembers.role, "admin")));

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
        // Self-leave: the member keeps the right to rejoin with the trip code.
        values.leftAt = now;
        values.removedAt = null;
        message = `${target.name} left the trip`;
        break;
      case "mark-left":
        // Admin removal: only an admin can add this member back.
        values.leftAt = now;
        values.removedAt = now;
        message = `${target.name} was removed from the trip`;
        break;
      case "mark-active":
        values.leftAt = null;
        values.removedAt = null;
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

    await db.update(tripMembers).set(values).where(eq(tripMembers.id, params.memberId));
    await db
      .update(trips)
      .set({ version: sql`${trips.version} + 1` })
      .where(eq(trips.id, params.id));

    await logActivity(params.id, access.user, `member-${data.action}`, message);

    return json({ ok: true });
  });
