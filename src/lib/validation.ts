import { z } from "zod";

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

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Tell us your name").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const joinSchema = z.object({
  code: z.string().trim().min(4, "Enter the join code"),
  name: z.string().trim().min(1, "Tell us your name").max(60).optional(),
});

export const demoLoginSchema = z.object({
  memberId: z.string().uuid(),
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
