import bcrypt from "bcryptjs";
import { eq, sql as drizzleSql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/lib/server/db/schema";
import {
  activity,
  expenseShares,
  expenses,
  legs,
  payments,
  stops,
  tripMembers,
  trips,
  users,
} from "../src/lib/server/db/schema";
import { installLocalDnsFix } from "../src/lib/server/dns-fix";
import { splitEqual } from "../src/lib/money";
import { isEligibleAt } from "../src/lib/ledger";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Run with --env-file=.env.local.");
}

installLocalDnsFix();
const pg = postgres(connectionString, { max: 1, prepare: false });
const db = drizzle(pg, { schema });

const JOIN_CODE = "RAJ7X2";
const SAMPLE_PASSWORD = "sample1234";

const PEOPLE = [
  { key: "aman", name: "Aman Sharma", email: "aman@demo.tripsplit.app", color: "teal" },
  { key: "riya", name: "Riya Mehta", email: "riya@demo.tripsplit.app", color: "coral" },
  { key: "karan", name: "Karan Singh", email: "karan@demo.tripsplit.app", color: "amber" },
  { key: "neha", name: "Neha Kapoor", email: "neha@demo.tripsplit.app", color: "indigo" },
  { key: "ishaan", name: "Ishaan Rao", email: "ishaan@demo.tripsplit.app", color: "emerald" },
] as const;

const at = (iso: string) => new Date(iso);

async function main() {
  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

  const userIds: Record<string, string> = {};
  for (const person of PEOPLE) {
    const [user] = await db
      .insert(users)
      .values({
        name: person.name,
        username: person.name.toLowerCase().replace(/\s+/g, "."),
        email: person.email,
        passwordHash,
        avatarColor: person.color,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          name: person.name,
          username: person.name.toLowerCase().replace(/\s+/g, "."),
          passwordHash,
          avatarColor: person.color,
        },
      })
      .returning();
    userIds[person.key] = user.id;
  }

  const existingTrips = await db
    .select({ id: trips.id })
    .from(trips)
    .where(eq(trips.joinCode, JOIN_CODE));

  for (const existing of existingTrips) {
    await db.delete(activity).where(eq(activity.tripId, existing.id));
    await db.delete(payments).where(eq(payments.tripId, existing.id));
    await db.delete(expenses).where(eq(expenses.tripId, existing.id));
    await db.delete(trips).where(eq(trips.id, existing.id));
  }

  const [trip] = await db
    .insert(trips)
    .values({
      name: "Rajasthan Roadtrip",
      origin: "Delhi",
      destination: "Udaipur",
      startDate: "2026-12-01",
      endDate: "2026-12-06",
      currency: "INR",
      joinCode: JOIN_CODE,
      adminUserId: userIds.aman,
      status: "active",
    })
    .returning();

  const memberWindows = [
    { key: "aman", role: "admin" as const, joinedAt: at("2026-12-01T00:00:00+05:30"), leftAt: null },
    { key: "riya", role: "member" as const, joinedAt: at("2026-12-01T00:00:00+05:30"), leftAt: null },
    { key: "karan", role: "member" as const, joinedAt: at("2026-12-01T00:00:00+05:30"), leftAt: null },
    { key: "neha", role: "member" as const, joinedAt: at("2026-12-04T10:00:00+05:30"), leftAt: null },
    { key: "ishaan", role: "member" as const, joinedAt: at("2026-12-01T00:00:00+05:30"), leftAt: at("2026-12-03T18:00:00+05:30") },
  ];

  const memberIds: Record<string, string> = {};
  for (const member of memberWindows) {
    const [row] = await db
      .insert(tripMembers)
      .values({
        tripId: trip.id,
        userId: userIds[member.key],
        role: member.role,
        joinedAt: member.joinedAt,
        leftAt: member.leftAt,
      })
      .returning();
    memberIds[member.key] = row.id;
  }

  const stopRows = [
    {
      name: "Delhi",
      position: 0,
      lat: 28.6139,
      lng: 77.209,
      arriveAt: at("2026-11-30T22:00:00+05:30"),
      departAt: at("2026-12-01T06:30:00+05:30"),
      notes: "Start early. Breakfast stop at Murthal.",
    },
    {
      name: "Jaipur",
      position: 1,
      lat: 26.9124,
      lng: 75.7873,
      arriveAt: at("2026-12-01T12:30:00+05:30"),
      departAt: at("2026-12-02T09:00:00+05:30"),
      notes: "Hawa Mahal at sunrise, then Chokhi Dhani for dinner.",
    },
    {
      name: "Ajmer",
      position: 2,
      lat: 26.4499,
      lng: 74.6399,
      arriveAt: at("2026-12-02T12:00:00+05:30"),
      departAt: at("2026-12-02T15:30:00+05:30"),
      notes: "Added mid-trip. Dargah visit and kachori lunch.",
    },
    {
      name: "Pushkar",
      position: 3,
      lat: 26.4899,
      lng: 74.5511,
      arriveAt: at("2026-12-02T16:00:00+05:30"),
      departAt: at("2026-12-03T10:00:00+05:30"),
      notes: "Sunset at the ghats. Scooters for the lake loop.",
    },
    {
      name: "Udaipur",
      position: 4,
      lat: 24.5854,
      lng: 73.7125,
      arriveAt: at("2026-12-03T17:30:00+05:30"),
      departAt: at("2026-12-06T11:00:00+05:30"),
      notes: "Lake palace, boat ride and one last thali.",
    },
  ];

  const stopIds: string[] = [];
  for (const stop of stopRows) {
    const [row] = await db
      .insert(stops)
      .values({ tripId: trip.id, ...stop })
      .returning();
    stopIds.push(row.id);
  }

  const legRows = [
    { mode: "train" as const, distanceKm: 280, durationMin: 270, estCostMinor: 360000 },
    { mode: "car" as const, distanceKm: 135, durationMin: 150, estCostMinor: 300000 },
    { mode: "bike" as const, distanceKm: 15, durationMin: 30, estCostMinor: 50000 },
    { mode: "bus" as const, distanceKm: 300, durationMin: 330, estCostMinor: 450000 },
  ];

  for (let index = 0; index < legRows.length; index += 1) {
    await db.insert(legs).values({
      tripId: trip.id,
      fromStopId: stopIds[index],
      toStopId: stopIds[index + 1],
      ...legRows[index],
    });
  }

  type ExpenseSeed = {
    title: string;
    amount: number;
    category: "stay" | "food" | "transport" | "activities" | "shopping" | "other";
    spentAt: string;
    paidBy: keyof typeof memberIds;
    participants: (keyof typeof memberIds)[];
    splitType?: "equal" | "exact";
    exact?: Partial<Record<keyof typeof memberIds, number>>;
    notes?: string;
  };

  const expenseSeeds: ExpenseSeed[] = [
    {
      title: "Delhi → Jaipur train tickets",
      amount: 360000,
      category: "transport",
      spentAt: "2026-12-01T06:00:00+05:30",
      paidBy: "aman",
      participants: ["aman", "riya", "karan", "ishaan"],
    },
    {
      title: "Jaipur haveli stay (2 nights)",
      amount: 900000,
      category: "stay",
      spentAt: "2026-12-01T14:00:00+05:30",
      paidBy: "aman",
      participants: ["aman", "riya", "karan", "ishaan"],
      notes: "Booked in advance. Non-refundable.",
    },
    {
      title: "Dinner at Chokhi Dhani",
      amount: 240000,
      category: "food",
      spentAt: "2026-12-02T20:00:00+05:30",
      paidBy: "riya",
      participants: ["aman", "riya", "karan", "ishaan"],
    },
    {
      title: "Jaipur → Ajmer cab",
      amount: 300000,
      category: "transport",
      spentAt: "2026-12-02T09:30:00+05:30",
      paidBy: "karan",
      participants: ["aman", "riya", "karan", "ishaan"],
    },
    {
      title: "Ajmer dargah + lunch",
      amount: 145000,
      category: "food",
      spentAt: "2026-12-02T13:00:00+05:30",
      paidBy: "karan",
      participants: ["aman", "riya", "karan", "ishaan"],
    },
    {
      title: "Pushkar sunset cafe",
      amount: 180000,
      category: "food",
      spentAt: "2026-12-03T17:00:00+05:30",
      paidBy: "ishaan",
      participants: ["aman", "riya", "karan", "ishaan"],
      notes: "Ishaan's last stop before heading home.",
    },
    {
      title: "Scooter rentals",
      amount: 120000,
      category: "transport",
      spentAt: "2026-12-04T11:00:00+05:30",
      paidBy: "karan",
      participants: ["aman", "riya", "karan", "neha"],
    },
    {
      title: "Pushkar → Udaipur bus",
      amount: 450000,
      category: "transport",
      spentAt: "2026-12-04T08:00:00+05:30",
      paidBy: "aman",
      participants: ["aman", "riya", "karan", "neha"],
      notes: "Neha joined after this bus, so she is not charged.",
    },
    {
      title: "Udaipur lake palace stay",
      amount: 600000,
      category: "stay",
      spentAt: "2026-12-05T12:00:00+05:30",
      paidBy: "riya",
      participants: ["aman", "riya", "karan", "neha"],
    },
    {
      title: "Boat ride + city palace",
      amount: 220000,
      category: "activities",
      spentAt: "2026-12-05T16:00:00+05:30",
      paidBy: "neha",
      participants: ["aman", "riya", "karan", "neha"],
    },
    {
      title: "Souvenirs",
      amount: 100000,
      category: "shopping",
      spentAt: "2026-12-05T18:00:00+05:30",
      paidBy: "riya",
      participants: ["aman", "riya", "karan", "neha"],
      splitType: "exact",
      exact: { aman: 20000, riya: 30000, karan: 30000, neha: 20000 },
    },
    {
      title: "Airport pickup (prepaid)",
      amount: 120000,
      category: "transport",
      spentAt: "2026-12-06T06:00:00+05:30",
      paidBy: "aman",
      participants: ["aman", "riya", "karan", "neha"],
      notes: "Fixed cost entered on day one.",
    },
  ];

  const windows = new Map(
    memberWindows.map((member) => [
      member.key,
      { joinedAt: member.joinedAt, leftAt: member.leftAt },
    ]),
  );

  for (const seed of expenseSeeds) {
    const spentAt = at(seed.spentAt);
    const participants = seed.participants.filter((key) =>
      isEligibleAt(windows.get(key)!, spentAt),
    );

    const [expense] = await db
      .insert(expenses)
      .values({
        tripId: trip.id,
        title: seed.title,
        amountMinor: seed.amount,
        category: seed.category,
        spentAt,
        paidByMemberId: memberIds[seed.paidBy],
        splitType: seed.splitType ?? "equal",
        notes: seed.notes ?? null,
        createdByUserId: userIds[seed.paidBy],
        createdAt: new Date(spentAt.getTime() + 60 * 60 * 1000),
      })
      .returning();

    if (seed.splitType === "exact" && seed.exact) {
      for (const key of participants) {
        const share = seed.exact[key] ?? 0;
        if (share > 0) {
          await db.insert(expenseShares).values({
            expenseId: expense.id,
            memberId: memberIds[key],
            shareMinor: share,
          });
        }
      }
    } else {
      const amounts = splitEqual(seed.amount, participants.length);
      for (let index = 0; index < participants.length; index += 1) {
        await db.insert(expenseShares).values({
          expenseId: expense.id,
          memberId: memberIds[participants[index]],
          shareMinor: amounts[index],
        });
      }
    }
  }

  const activitySeeds = [
    { key: "aman", type: "trip-created", message: "Aman created Rajasthan Roadtrip", at: "2026-12-01T05:30:00+05:30" },
    { key: "riya", type: "member-joined", message: "Riya joined the trip", at: "2026-12-01T05:45:00+05:30" },
    { key: "karan", type: "member-joined", message: "Karan joined the trip", at: "2026-12-01T06:00:00+05:30" },
    { key: "ishaan", type: "member-joined", message: "Ishaan joined the trip", at: "2026-12-01T06:10:00+05:30" },
    { key: "aman", type: "stop-added", message: "Aman added Ajmer between Jaipur and Pushkar", at: "2026-12-02T08:00:00+05:30" },
    { key: "ishaan", type: "member-leave", message: "Ishaan left the trip", at: "2026-12-03T18:00:00+05:30" },
    { key: "neha", type: "member-joined", message: "Neha joined the trip", at: "2026-12-04T10:00:00+05:30" },
    { key: "aman", type: "expense-added", message: "Aman added Airport pickup (prepaid) · ₹1,200", at: "2026-12-06T06:05:00+05:30" },
  ];

  for (const entry of activitySeeds) {
    await db.insert(activity).values({
      tripId: trip.id,
      actorUserId: userIds[entry.key],
      actorName: PEOPLE.find((person) => person.key === entry.key)?.name ?? entry.key,
      type: entry.type,
      message: entry.message,
      createdAt: at(entry.at),
    });
  }

  const totalRows = await db
    .select({ total: drizzleSql<number>`coalesce(sum(amount_minor), 0)::int` })
    .from(expenses)
    .where(eq(expenses.tripId, trip.id));

  console.log(`Seeded "${trip.name}" (${trip.id})`);
  console.log(`Members: ${memberWindows.length}, stops: ${stopRows.length}, expenses: ${expenseSeeds.length}`);
  console.log(`Total spend: ₹${(Number(totalRows[0]?.total ?? 0) / 100).toLocaleString("en-IN")}`);
  console.log(`Join code: ${JOIN_CODE}`);
  console.log(`Sample password for all sample accounts: ${SAMPLE_PASSWORD}`);
  console.log(`Sample usernames: ${PEOPLE.map((person) => person.key).join(", ")}`);

  await pg.end();
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});
