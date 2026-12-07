/** Collapse accidental whitespace while keeping the name readable. */
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Names are the login identifier. Matching is case-insensitive and ignores
 * repeated whitespace; the readable spelling is still stored on the user.
 */
export function loginKey(value: string): string {
  return normalizeName(value).toLowerCase();
}
