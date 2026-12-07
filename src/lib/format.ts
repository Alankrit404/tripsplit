export const APP_TIME_ZONE = "Asia/Kolkata";

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00+05:30`)
    : new Date(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

export function formatDateShort(value: string | Date): string {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00+05:30`)
    : new Date(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: APP_TIME_ZONE,
  }).format(new Date(value));
}

export function formatTime(value: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: APP_TIME_ZONE,
  }).format(new Date(value));
}

export function dayKey(value: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: APP_TIME_ZONE,
  }).format(new Date(value));
}

export function dayLabel(value: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: APP_TIME_ZONE,
  }).format(new Date(value));
}

export function dateOnlyToDate(value: string): Date {
  return new Date(`${value}T12:00:00+05:30`);
}

export function daysBetween(startDate: string, endDate: string): string[] {
  const days: string[] = [];
  const start = dateOnlyToDate(startDate);
  const end = dateOnlyToDate(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return days;
  const cursor = new Date(start);
  for (let guard = 0; guard < 120 && cursor <= end; guard += 1) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function relativeDayLabel(date: string, startDate: string): string {
  const start = dateOnlyToDate(startDate).getTime();
  const targetKey = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : dayKey(date);
  const target = dateOnlyToDate(targetKey).getTime();
  const diff = Math.round((target - start) / 86_400_000) + 1;
  return `Day ${diff}`;
}

export function toDateTimeInput(value: string | Date | null): string {
  if (!value) return "";
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: APP_TIME_ZONE,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const hour = map.hour === "24" ? "00" : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

export function fromDateTimeInput(value: string): string {
  // Interpret a datetime-local value as IST so the whole app shares one clock.
  if (!value) return "";
  return new Date(`${value}:00+05:30`).toISOString();
}
