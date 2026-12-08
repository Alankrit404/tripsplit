import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildUpiPaymentLink,
  clearPendingPayment,
  isValidUpiId,
  readPendingPayment,
  rememberPendingPayment,
  type PendingUpiPayment,
} from "../src/lib/upi";

describe("buildUpiPaymentLink", () => {
  it("builds a standard UPI intent with the payee, amount and note", () => {
    const link = buildUpiPaymentLink({
      upiId: "ayush@okhdfcbank",
      payeeName: "Ayush Sharma",
      amountMinor: 273333,
      note: "TripSplit · Rajasthan Road Trip",
    });

    expect(link).toBe(
      "upi://pay?pa=ayush@okhdfcbank&pn=Ayush%20Sharma&am=2733.33&cu=INR&tn=TripSplit%20%C2%B7%20Rajasthan%20Road%20Trip",
    );
  });

  it("always writes two decimal places", () => {
    const link = buildUpiPaymentLink({
      upiId: "friend@ybl",
      payeeName: "Friend",
      amountMinor: 120000,
    });

    expect(link).toContain("&am=1200.00&");
  });

  it("encodes names with special characters", () => {
    const link = buildUpiPaymentLink({
      upiId: "friend@ybl",
      payeeName: "A & B",
      amountMinor: 100,
    });

    expect(link).toContain("pn=A%20%26%20B");
  });

  it("rejects non-positive amounts", () => {
    expect(() =>
      buildUpiPaymentLink({
        upiId: "friend@ybl",
        payeeName: "Friend",
        amountMinor: 0,
      }),
    ).toThrow();
  });
});

describe("isValidUpiId", () => {
  it.each([
    "ayush@okhdfcbank",
    "9876543210@ybl",
    "name.surname-1@paytm",
    "a@upi",
  ])("accepts %s", (value) => {
    expect(isValidUpiId(value)).toBe(true);
  });

  it.each([
    "",
    "name",
    "@bank",
    "name@",
    "name@@bank",
    "name @bank",
    "name@bank extra",
  ])("rejects %s", (value) => {
    expect(isValidUpiId(value)).toBe(false);
  });
});

class MemoryStorage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
}

describe("pending UPI payment memory", () => {
  let storage: MemoryStorage;

  const payment = (overrides: Partial<PendingUpiPayment> = {}): PendingUpiPayment => ({
    tripId: "trip-1",
    fromMemberId: "member-a",
    toMemberId: "member-b",
    amountMinor: 50000,
    createdAt: Date.now(),
    ...overrides,
  });

  beforeEach(() => {
    storage = new MemoryStorage();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("round-trips a fresh payment", () => {
    const pending = payment();
    rememberPendingPayment(pending);
    expect(readPendingPayment("trip-1")).toEqual(pending);
  });

  it("ignores a payment stored for a different trip", () => {
    rememberPendingPayment(payment({ tripId: "trip-2" }));
    expect(readPendingPayment("trip-1")).toBeNull();
  });

  it("expires and removes a payment older than 24 hours", () => {
    rememberPendingPayment(payment({ createdAt: Date.now() - 25 * 60 * 60 * 1000 }));
    expect(readPendingPayment("trip-1")).toBeNull();
    expect(storage.getItem("tripsplit-pending-upi:trip-1")).toBeNull();
  });

  it("rejects malformed stored JSON", () => {
    storage.setItem("tripsplit-pending-upi:trip-1", "{not json");
    expect(readPendingPayment("trip-1")).toBeNull();

    storage.setItem("tripsplit-pending-upi:trip-1", JSON.stringify({ tripId: "trip-1" }));
    expect(readPendingPayment("trip-1")).toBeNull();
  });

  it("clears a recorded payment", () => {
    rememberPendingPayment(payment());
    clearPendingPayment("trip-1");
    expect(readPendingPayment("trip-1")).toBeNull();
  });

  it("degrades quietly when storage is unavailable", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => rememberPendingPayment(payment())).not.toThrow();
    expect(readPendingPayment("trip-1")).toBeNull();
    expect(() => clearPendingPayment("trip-1")).not.toThrow();
  });
});
