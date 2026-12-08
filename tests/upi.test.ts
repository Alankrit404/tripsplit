import { describe, expect, it } from "vitest";
import { buildUpiPaymentLink, isValidUpiId } from "../src/lib/upi";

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
