/**
 * UPI helpers. TripSplit never handles money — it only builds a standard
 * `upi://pay` intent so the user's UPI app can take over, and remembers that
 * the user started a payment so they can mark it paid when they come back.
 */

const UPI_ID_PATTERN = /^[a-zA-Z0-9._-]{1,100}@[a-zA-Z][a-zA-Z0-9._-]{1,64}$/;
const PENDING_KEY_PREFIX = "tripsplit-pending-upi:";
const PENDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function isValidUpiId(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 120 && UPI_ID_PATTERN.test(trimmed);
}

export function buildUpiPaymentLink({
  upiId,
  payeeName,
  amountMinor,
  currency = "INR",
  note = "TripSplit",
}: {
  upiId: string;
  payeeName: string;
  amountMinor: number;
  currency?: string;
  note?: string;
}): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new Error("UPI payments need a positive amount in minor units");
  }

  const amount = (amountMinor / 100).toFixed(2);
  const params = [
    // Keep `@` readable for UPI apps that parse the VPA without decoding.
    `pa=${encodeURIComponent(upiId.trim()).replace(/%40/g, "@")}`,
    `pn=${encodeURIComponent(payeeName.trim())}`,
    `am=${amount}`,
    `cu=${encodeURIComponent(currency)}`,
    `tn=${encodeURIComponent(note)}`,
  ];

  return `upi://pay?${params.join("&")}`;
}

export type PendingUpiPayment = {
  tripId: string;
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
  createdAt: number;
};

function storageKey(tripId: string): string {
  return `${PENDING_KEY_PREFIX}${tripId}`;
}

export function rememberPendingPayment(payment: PendingUpiPayment): void {
  try {
    localStorage.setItem(storageKey(payment.tripId), JSON.stringify(payment));
  } catch {
    // Storage can be unavailable (private mode, quota). The UPI link still works.
  }
}

export function readPendingPayment(tripId: string): PendingUpiPayment | null {
  try {
    const raw = localStorage.getItem(storageKey(tripId));
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;

    const payment = parsed as Partial<PendingUpiPayment>;
    if (
      typeof payment.tripId !== "string" ||
      payment.tripId !== tripId ||
      typeof payment.fromMemberId !== "string" ||
      typeof payment.toMemberId !== "string" ||
      typeof payment.amountMinor !== "number" ||
      !Number.isSafeInteger(payment.amountMinor) ||
      payment.amountMinor <= 0 ||
      typeof payment.createdAt !== "number" ||
      !Number.isFinite(payment.createdAt)
    ) {
      return null;
    }

    if (Date.now() - payment.createdAt > PENDING_MAX_AGE_MS) {
      clearPendingPayment(tripId);
      return null;
    }

    return payment as PendingUpiPayment;
  } catch {
    return null;
  }
}

export function clearPendingPayment(tripId: string): void {
  try {
    localStorage.removeItem(storageKey(tripId));
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}
