/**
 * All money is stored and computed in integer minor units (paise for INR).
 * Never use floating point for balances or splits.
 */

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MoneyError";
  }
}

export function parseAmountToMinor(input: string | number): number {
  const raw = String(input).trim().replace(/,/g, "").replace(/[₹$€£]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new MoneyError("Enter a valid amount with up to 2 decimal places");
  }
  const [whole, fraction = ""] = raw.split(".");
  const minor = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor <= 0) {
    throw new MoneyError("Amount must be greater than zero");
  }
  if (minor > 100_000_000_00) {
    throw new MoneyError("Amount is too large");
  }
  return minor;
}

export function minorToInput(minor: number): string {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100);
  const cents = abs % 100;
  return cents === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(cents).padStart(2, "0")}`;
}

export function formatMoney(minor: number, currency = "INR"): string {
  const value = minor / 100;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

/**
 * Split a total into `count` integer shares that sum exactly to the total.
 * The first `remainder` shares get one extra minor unit (largest remainder).
 */
export function splitEqual(totalMinor: number, count: number): number[] {
  if (!Number.isInteger(totalMinor) || totalMinor < 0) {
    throw new Error("Total must be a non-negative integer");
  }
  if (!Number.isInteger(count) || count <= 0) {
    throw new Error("Need at least one participant");
  }
  const base = Math.floor(totalMinor / count);
  const remainder = totalMinor - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

/** Validate exact shares: positive/zero integers that add up to the total. */
export function validateExactShares(totalMinor: number, shares: number[]): void {
  if (shares.length === 0) throw new MoneyError("Select at least one participant");
  if (shares.some((share) => !Number.isInteger(share) || share < 0)) {
    throw new MoneyError("Each share must be a valid amount");
  }
  const sum = shares.reduce((acc, share) => acc + share, 0);
  if (sum !== totalMinor) {
    throw new MoneyError("Exact shares must add up to the total amount");
  }
}
