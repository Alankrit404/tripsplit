import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Drizzle schema — the source of truth for the Postgres shape.
 *
 * Money columns are integer minor units (`*_minor`), never floats. Membership
 * uses a soft `leftAt` timestamp instead of deleting rows, so historical
 * expenses keep pointing at a real member and balances stay reproducible.
 * `email` is optional because signup only needs a username; guests have no
 * password hash at all.
 */
export const memberRoleEnum = pgEnum("member_role", ["admin", "member"]);
export const splitTypeEnum = pgEnum("split_type", ["equal", "exact"]);
export const expenseCategoryEnum = pgEnum("expense_category", [
  "stay",
  "food",
  "transport",
  "activities",
  "shopping",
  "other",
]);
export const travelModeEnum = pgEnum("travel_mode", [
  "car",
  "bus",
  "train",
  "flight",
  "bike",
  "walk",
]);
export const tripStatusEnum = pgEnum("trip_status", ["active", "closed"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    username: text("username"),
    email: text("email"),
    passwordHash: text("password_hash"),
    isGuest: boolean("is_guest").notNull().default(false),
    avatarColor: text("avatar_color").notNull().default("teal"),
    // Optional UPI VPA used to build one-tap payment links for trip mates.
    upiId: text("upi_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("users_email_uq").on(t.email),
    // The username is the login identifier, so it must be unique among
    // password users. Display names can repeat. Guests have no username.
    uniqueIndex("users_login_username_uq")
      .on(sql`lower(regexp_replace(btrim(username), '\\s+', ' ', 'g'))`)
      .where(sql`password_hash is not null`),
  ],
);

export const trips = pgTable(
  "trips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    origin: text("origin").notNull(),
    destination: text("destination").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    currency: text("currency").notNull().default("INR"),
    joinCode: text("join_code").notNull(),
    adminUserId: uuid("admin_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: tripStatusEnum("status").notNull().default("active"),
    version: integer("version").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("trips_join_code_uq").on(t.joinCode)],
);

export const tripMembers = pgTable(
  "trip_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRoleEnum("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    leftAt: timestamp("left_at", { withTimezone: true }),
    removedAt: timestamp("removed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("trip_members_trip_user_uq").on(t.tripId, t.userId),
    index("trip_members_trip_idx").on(t.tripId),
  ],
);

export const stops = pgTable(
  "stops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    arriveAt: timestamp("arrive_at", { withTimezone: true }),
    departAt: timestamp("depart_at", { withTimezone: true }),
    notes: text("notes"),
  },
  (t) => [index("stops_trip_position_idx").on(t.tripId, t.position)],
);

export const legs = pgTable(
  "legs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    fromStopId: uuid("from_stop_id")
      .notNull()
      .references(() => stops.id, { onDelete: "cascade" }),
    toStopId: uuid("to_stop_id")
      .notNull()
      .references(() => stops.id, { onDelete: "cascade" }),
    mode: travelModeEnum("mode").notNull().default("car"),
    distanceKm: doublePrecision("distance_km"),
    durationMin: integer("duration_min"),
    estCostMinor: integer("est_cost_minor"),
  },
  (t) => [uniqueIndex("legs_from_stop_uq").on(t.fromStopId)],
);

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    amountMinor: integer("amount_minor").notNull(),
    category: expenseCategoryEnum("category").notNull().default("other"),
    spentAt: timestamp("spent_at", { withTimezone: true }).notNull(),
    paidByMemberId: uuid("paid_by_member_id")
      .notNull()
      .references(() => tripMembers.id, { onDelete: "restrict" }),
    splitType: splitTypeEnum("split_type").notNull().default("equal"),
    notes: text("notes"),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("expenses_trip_spent_idx").on(t.tripId, t.spentAt),
    index("expenses_paid_by_idx").on(t.paidByMemberId),
  ],
);

export const expenseShares = pgTable(
  "expense_shares",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    expenseId: uuid("expense_id")
      .notNull()
      .references(() => expenses.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => tripMembers.id, { onDelete: "restrict" }),
    shareMinor: integer("share_minor").notNull(),
    isOverride: boolean("is_override").notNull().default(false),
  },
  (t) => [
    uniqueIndex("expense_shares_expense_member_uq").on(t.expenseId, t.memberId),
    index("expense_shares_member_idx").on(t.memberId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    fromMemberId: uuid("from_member_id")
      .notNull()
      .references(() => tripMembers.id, { onDelete: "restrict" }),
    toMemberId: uuid("to_member_id")
      .notNull()
      .references(() => tripMembers.id, { onDelete: "restrict" }),
    amountMinor: integer("amount_minor").notNull(),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_trip_idx").on(t.tripId)],
);

export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    actorName: text("actor_name").notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("activity_trip_created_idx").on(t.tripId, t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type TripMember = typeof tripMembers.$inferSelect;
export type Stop = typeof stops.$inferSelect;
export type Leg = typeof legs.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type ExpenseShare = typeof expenseShares.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Activity = typeof activity.$inferSelect;
export type TravelMode = (typeof travelModeEnum.enumValues)[number];
export type ExpenseCategory = (typeof expenseCategoryEnum.enumValues)[number];
export type SplitType = (typeof splitTypeEnum.enumValues)[number];
