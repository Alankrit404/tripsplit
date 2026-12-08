import { describe, expect, it } from "vitest";
import {
  assistantSchema,
  expenseSchema,
  loginSchema,
  paymentSchema,
  profileUpdateSchema,
  signupSchema,
  tripCreateSchema,
} from "../src/lib/validation";

const memberA = "11111111-1111-4111-8111-111111111111";
const memberB = "22222222-2222-4222-8222-222222222222";

describe("signupSchema", () => {
  it("normalizes the display name and lowercases the username", () => {
    const parsed = signupSchema.parse({
      name: "  Aman   Sharma ",
      username: " Aman.Sharma ",
      password: "long-enough",
    });
    expect(parsed.name).toBe("Aman Sharma");
    expect(parsed.username).toBe("aman.sharma");
  });

  it("rejects a username with spaces or symbols", () => {
    expect(
      signupSchema.safeParse({
        name: "Aman",
        username: "aman sharma",
        password: "long-enough",
      }).success,
    ).toBe(false);
  });

  it("rejects passwords shorter than eight characters", () => {
    expect(
      signupSchema.safeParse({
        name: "Aman",
        username: "aman",
        password: "short",
      }).success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("accepts a normalized username and a non-empty password", () => {
    const parsed = loginSchema.parse({ username: " Aman.Sharma ", password: "x" });
    expect(parsed.username).toBe("aman.sharma");
  });

  it("rejects an empty password", () => {
    expect(loginSchema.safeParse({ username: "aman", password: "" }).success).toBe(false);
  });
});

describe("profileUpdateSchema", () => {
  it("trims a valid UPI ID and treats blank input as removal", () => {
    expect(profileUpdateSchema.parse({ upiId: " name@okhdfcbank " }).upiId).toBe(
      "name@okhdfcbank",
    );
    expect(profileUpdateSchema.parse({ upiId: "   " }).upiId).toBeNull();
    expect(profileUpdateSchema.parse({ upiId: null }).upiId).toBeNull();
  });

  it("rejects malformed UPI IDs", () => {
    expect(profileUpdateSchema.safeParse({ upiId: "not-a-vpa" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ upiId: "name@bank extra" }).success).toBe(false);
  });
});

describe("tripCreateSchema", () => {
  it("rejects an end date before the start date", () => {
    const result = tripCreateSchema.safeParse({
      name: "Trip",
      origin: "Delhi",
      destination: "Jaipur",
      startDate: "2026-12-10",
      endDate: "2026-12-09",
      currency: "INR",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a same-day trip", () => {
    const result = tripCreateSchema.safeParse({
      name: "Day trip",
      origin: "Delhi",
      destination: "Agra",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      currency: "INR",
    });
    expect(result.success).toBe(true);
  });
});

describe("expenseSchema", () => {
  const base = {
    title: "Dinner",
    amount: "1200",
    category: "food",
    spentAt: "2026-12-02T20:00",
    paidByMemberId: memberA,
    participantIds: [memberA],
  };

  it("requires exact shares when the split type is exact", () => {
    expect(expenseSchema.safeParse({ ...base, splitType: "exact" }).success).toBe(false);
    expect(
      expenseSchema.safeParse({
        ...base,
        splitType: "exact",
        exactShares: [{ memberId: memberA, amount: "1200" }],
      }).success,
    ).toBe(true);
  });

  it("rejects an empty participant list", () => {
    expect(
      expenseSchema.safeParse({ ...base, splitType: "equal", participantIds: [] }).success,
    ).toBe(false);
  });
});

describe("paymentSchema", () => {
  it("rejects paying yourself", () => {
    expect(
      paymentSchema.safeParse({
        fromMemberId: memberA,
        toMemberId: memberA,
        amount: "100",
      }).success,
    ).toBe(false);
  });

  it("accepts a payment between two different members", () => {
    expect(
      paymentSchema.safeParse({
        fromMemberId: memberA,
        toMemberId: memberB,
        amount: "100",
      }).success,
    ).toBe(true);
  });
});

describe("assistantSchema", () => {
  it("rejects an empty or oversized question", () => {
    expect(assistantSchema.safeParse({ message: "   " }).success).toBe(false);
    expect(assistantSchema.safeParse({ message: "x".repeat(1_201) }).success).toBe(false);
  });
});
