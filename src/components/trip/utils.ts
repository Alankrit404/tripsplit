import type { StateMember, TripState } from "@/lib/types";

export function memberMap(state: TripState): Map<string, StateMember> {
  return new Map(state.members.map((member) => [member.id, member]));
}

export function memberName(state: TripState, memberId: string): string {
  return state.members.find((member) => member.id === memberId)?.name ?? "Someone";
}

export function memberColor(state: TripState, memberId: string): string {
  return state.members.find((member) => member.id === memberId)?.avatarColor ?? "teal";
}

export function shortName(name: string): string {
  return name.split(/\s+/)[0] ?? name;
}

export function dayCount(state: TripState): number {
  const start = new Date(`${state.trip.startDate}T12:00:00+05:30`).getTime();
  const end = new Date(`${state.trip.endDate}T12:00:00+05:30`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
}

export function isMemberEligible(
  member: StateMember,
  at: Date,
): boolean {
  const joined = new Date(member.joinedAt).getTime();
  const left = member.leftAt ? new Date(member.leftAt).getTime() : null;
  const time = at.getTime();
  if (Number.isNaN(time)) return false;
  if (time < joined) return false;
  if (left !== null && time > left) return false;
  return true;
}

export function canEditExpense(state: TripState, expenseId: string): boolean {
  const expense = state.expenses.find((row) => row.id === expenseId);
  if (!expense) return false;
  return state.me.role === "admin" || expense.createdByUserId === state.me.userId;
}
