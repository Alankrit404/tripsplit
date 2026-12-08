/**
 * Request-body contracts for every write endpoint.
 *
 * Zod runs on the server for every mutation, so a malformed or hand-crafted
 * request fails with a 400 before it can reach SQL. The transforms are part of
 * the contract rather than the UI: names are collapsed to single spaces and
 * usernames are lowercased, so " Aman.S " and "aman.s" resolve to one account.
 */
import { z } from "zod";
import { normalizeName } from "$lib/names";
import { isValidUpiId } from "$lib/upi";

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date (YYYY-MM-DD)");

const isoDate = z
  .string()
  .min(1, "Pick a date and time")
  .refine((value) => !Number.isNaN(new Date(value).getTime()), "Pick a valid date and time");

const amountValue = z.union([z.string(), z.number()]);

const name = z.string().trim().min(1, "This field is required").max(80);
const shortText = z.string().trim().max(300);

const accountName = z
  .string()
  .trim()
  .min(1, "Tell us your name")
  .max(60, "Keep your name under 60 characters")
  .transform(normalizeName);

const username = z
  .string()
  .trim()
  .min(1, "Pick a username")
  .max(30, "Keep your username under 30 characters")
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Use only letters, numbers, dots, underscores and hyphens",
  )
  .transform((value) => value.toLowerCase());

export const signupSchema = z.object({
  name: accountName,
  username,
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

export const loginSchema = z.object({
  username,
  password: z.string().min(1, "Enter your password"),
});

export const joinSchema = z.object({
  code: z.string().trim().min(4, "Enter the join code"),
  name: z.string().trim().min(1, "Tell us your name").max(60).optional(),
});

export const profileUpdateSchema = z.object({
  upiId: z
    .union([z.string(), z.null()])
    .transform((value) => {
      if (value === null) return null;
      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((value) => value === null || isValidUpiId(value), {
      message: "Enter a valid UPI ID like name@okhdfcbank",
    }),
});

const tripBase = z.object({
  name,
  origin: name,
  destination: name,
  startDate: dateOnly,
  endDate: dateOnly,
  currency: z.string().trim().length(3, "Use a 3-letter currency code").default("INR"),
});

export const tripCreateSchema = tripBase.refine(
  (data) => data.endDate >= data.startDate,
  { message: "The end date must be on or after the start date", path: ["endDate"] },
);

export const tripUpdateSchema = tripBase
  .partial()
  .extend({ currency: z.string().trim().length(3).optional() })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: "The end date must be on or after the start date",
    path: ["endDate"],
  });

export const stopCreateSchema = z.object({
  name,
  position: z.number().int().min(0).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  arriveAt: isoDate.nullable().optional(),
  departAt: isoDate.nullable().optional(),
  notes: shortText.nullable().optional(),
});

export const stopUpdateSchema = z.object({
  name: name.optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  arriveAt: isoDate.nullable().optional(),
  departAt: isoDate.nullable().optional(),
  notes: shortText.nullable().optional(),
});

export const reorderSchema = z.object({
  stopIds: z.array(z.string().uuid()).min(2),
  version: z.number().int().min(0),
});

export const legUpdateSchema = z.object({
  mode: z.enum(["car", "bus", "train", "flight", "bike", "walk"]).optional(),
  distanceKm: z.number().min(0).max(20_000).nullable().optional(),
  durationMin: z.number().int().min(0).max(20_000).nullable().optional(),
  estCostMinor: z.number().int().min(0).nullable().optional(),
});

export const expenseSchema = z
  .object({
    title: z.string().trim().min(1, "Add a title").max(80),
    amount: amountValue,
    category: z.enum(["stay", "food", "transport", "activities", "shopping", "other"]),
    spentAt: isoDate,
    paidByMemberId: z.string().uuid(),
    splitType: z.enum(["equal", "exact"]),
    participantIds: z.array(z.string().uuid()).min(1, "Pick at least one person"),
    exactShares: z
      .array(z.object({ memberId: z.string().uuid(), amount: amountValue }))
      .optional(),
    overrides: z.array(z.string().uuid()).optional(),
    notes: shortText.nullable().optional(),
  })
  .refine(
    (data) => data.splitType !== "exact" || (data.exactShares?.length ?? 0) > 0,
    { message: "Add an exact amount for each person", path: ["exactShares"] },
  );

export const paymentSchema = z
  .object({
    fromMemberId: z.string().uuid(),
    toMemberId: z.string().uuid(),
    amount: amountValue,
  })
  .refine((data) => data.fromMemberId !== data.toMemberId, {
    message: "Pick two different people",
    path: ["toMemberId"],
  });

export const memberActionSchema = z.object({
  action: z.enum(["leave", "mark-left", "mark-active", "promote", "demote"]),
});

export const closeTripSchema = z.object({
  closed: z.boolean(),
});

export const geocodeSchema = z.object({
  q: z.string().trim().min(2).max(120),
});

export const assistantSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Ask the assistant something")
    .max(1200, "Keep your question under 1,200 characters"),
  interactionId: z.string().trim().min(1).max(200).nullable().optional(),
});
