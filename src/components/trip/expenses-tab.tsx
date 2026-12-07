"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { dayKey, formatDateTime, relativeDayLabel } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { CATEGORY_META, type ExpenseCategory, type TripState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, Badge, Button, Card, EmptyState, Input } from "@/components/ui";
import { canEditExpense, memberName, shortName } from "@/components/trip/utils";
import type { StateExpense } from "@/lib/types";

export function ExpensesTab({
  state,
  onAdd,
  onEdit,
  refresh,
}: {
  state: TripState;
  onAdd: () => void;
  onEdit: (expense: StateExpense) => void;
  refresh: () => Promise<unknown>;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExpenseCategory | "all">("all");
  const [memberFilter, setMemberFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return state.expenses.filter((expense) => {
      if (category !== "all" && expense.category !== category) return false;
      if (memberFilter !== "all") {
        const involves =
          expense.paidByMemberId === memberFilter ||
          expense.shares.some((share) => share.memberId === memberFilter);
        if (!involves) return false;
      }
      if (query.trim()) {
        const needle = query.trim().toLowerCase();
        const haystack = `${expense.title} ${memberName(state, expense.paidByMemberId)} ${expense.notes ?? ""}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [state, query, category, memberFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, StateExpense[]>();
    for (const expense of filtered) {
      const key = dayKey(expense.spentAt);
      const list = map.get(key) ?? [];
      list.push(expense);
      map.set(key, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, rows]) => ({
        date,
        rows: rows.sort((a, b) => +new Date(b.spentAt) - +new Date(a.spentAt)),
        total: rows.reduce((acc, row) => acc + row.amountMinor, 0),
      }));
  }, [filtered]);

  const visibleTotal = filtered.reduce((acc, expense) => acc + expense.amountMinor, 0);

  async function remove(expense: StateExpense) {
    if (
      !window.confirm(
        `Delete "${expense.title}" (${formatMoney(expense.amountMinor, state.trip.currency)})? This updates everyone's balance.`,
      )
    ) {
      return;
    }
    setDeleting(expense.id);
    try {
      await api(`/api/trips/${state.trip.id}/expenses/${expense.id}`, { method: "DELETE" });
      toast.success("Expense deleted");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the expense");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl leading-tight">Expenses</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {state.expenses.length} {state.expenses.length === 1 ? "entry" : "entries"} ·{" "}
            <span className="font-semibold text-ink">
              {formatMoney(visibleTotal, state.trip.currency)}
            </span>{" "}
            {category !== "all" || memberFilter !== "all" || query ? "shown" : "total"}
          </p>
        </div>
        <Button onClick={onAdd} className="hidden sm:inline-flex">
          <Plus className="size-4" /> Add expense
        </Button>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <Input
            placeholder="Search expenses, notes or who paid…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition",
              category === "all"
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-ink-soft hover:border-ink/20",
            )}
          >
            All categories
          </button>
          {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition",
                category === key
                  ? "border-teal bg-teal-soft text-teal-dark"
                  : "border-line bg-white text-ink-soft hover:border-ink/20",
              )}
            >
              <span>{CATEGORY_META[key].emoji}</span> {CATEGORY_META[key].label}
            </button>
          ))}
        </div>
        <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
          <Users className="ml-1 size-3.5 shrink-0 text-ink-soft" />
          <button
            type="button"
            onClick={() => setMemberFilter("all")}
            className={cn(
              "inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-[11px] font-medium transition",
              memberFilter === "all" ? "bg-ink text-white" : "bg-white text-ink-soft hover:bg-sand-dark",
            )}
          >
            Everyone
          </button>
          {state.members.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => setMemberFilter(member.id)}
              className={cn(
                "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition",
                memberFilter === member.id
                  ? "bg-teal text-white"
                  : "bg-white text-ink-soft hover:bg-sand-dark",
              )}
            >
              {shortName(member.name)}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          emoji="🧾"
          title={state.expenses.length === 0 ? "No expenses yet" : "Nothing matches"}
          body={
            state.expenses.length === 0
              ? "Add the first taxi, hotel or plate of kachoris. The split is worked out automatically."
              : "Try a different search or category filter."
          }
          action={
            state.expenses.length === 0 ? (
              <Button onClick={onAdd}>
                <Plus className="size-4" /> Add the first expense
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.date}>
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    {relativeDayLabel(group.date, state.trip.startDate)}
                  </h3>
                  <span className="text-[11px] text-ink-soft/70">
                    {new Date(`${group.date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
                <span className="text-xs font-semibold tabular-nums text-ink">
                  {formatMoney(group.total, state.trip.currency)}
                </span>
              </div>
              <Card className="divide-y divide-line overflow-hidden">
                {group.rows.map((expense) => {
                  const meta = CATEGORY_META[expense.category];
                  const myShare = expense.shares.find(
                    (share) => share.memberId === state.me.memberId,
                  );
                  const paidByMe = expense.paidByMemberId === state.me.memberId;
                  const isOpen = expanded === expense.id;
                  const editable = canEditExpense(state, expense.id) && state.trip.status === "active";
                  return (
                    <div key={expense.id}>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : expense.id)}
                        className="flex w-full items-start gap-3 px-3.5 py-3 text-left transition hover:bg-sand/50 sm:px-4"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sand-dark/70 text-base">
                          {meta.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-ink">
                              {expense.title}
                            </span>
                            {expense.splitType === "exact" ? (
                              <span className="rounded bg-sand-dark px-1.5 py-0.5 text-[9px] font-semibold text-ink-soft">
                                EXACT
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-soft">
                            <span>
                              {paidByMe ? "You" : shortName(memberName(state, expense.paidByMemberId))} paid
                            </span>
                            <span>·</span>
                            <span>{formatDateTime(expense.spentAt)}</span>
                            <span>·</span>
                            <span>{expense.shares.length} sharing</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums text-ink">
                            {formatMoney(expense.amountMinor, state.trip.currency)}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 block text-[10px] font-medium tabular-nums",
                              paidByMe ? "text-teal" : myShare ? "text-coral" : "text-ink-soft",
                            )}
                          >
                            {paidByMe
                              ? `you get back ${formatMoney(expense.amountMinor - (myShare?.shareMinor ?? 0), state.trip.currency)}`
                              : myShare
                                ? `your share ${formatMoney(myShare.shareMinor, state.trip.currency)}`
                                : "not involved"}
                          </span>
                        </span>
                        <ChevronDown
                          className={cn(
                            "mt-1 size-4 shrink-0 text-ink-soft transition",
                            isOpen && "rotate-180",
                          )}
                        />
                      </button>

                      {isOpen ? (
                        <div className="border-t border-dashed border-line bg-sand/40 px-3.5 py-3 sm:px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {expense.shares.map((share) => (
                              <span
                                key={share.memberId}
                                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white py-0.5 pl-0.5 pr-2 text-[11px]"
                              >
                                <Avatar
                                  name={memberName(state, share.memberId)}
                                  color={state.members.find((member) => member.id === share.memberId)?.avatarColor}
                                  size="xs"
                                  className="size-4 text-[7px]"
                                />
                                {shortName(memberName(state, share.memberId))}
                                <span className="font-semibold tabular-nums">
                                  {formatMoney(share.shareMinor, state.trip.currency)}
                                </span>
                                {share.isOverride ? <Badge tone="gold">override</Badge> : null}
                              </span>
                            ))}
                          </div>
                          {expense.notes ? (
                            <p className="mt-2.5 text-xs italic text-ink-soft">
                              “{expense.notes}”
                            </p>
                          ) : null}
                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-[10px] text-ink-soft">
                              Added by {shortName(memberName(state, state.members.find((member) => member.userId === expense.createdByUserId)?.id ?? ""))}
                            </span>
                            {editable ? (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => onEdit(expense)}
                                  className="h-8"
                                >
                                  <Pencil className="size-3.5" /> Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => remove(expense)}
                                  loading={deleting === expense.id}
                                  className="h-8"
                                >
                                  {deleting === expense.id ? null : <Trash2 className="size-3.5" />}
                                  Delete
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </Card>
            </div>
          ))}
        </div>
      )}

      {state.trip.status === "closed" ? (
        <p className="rounded-xl bg-sand-dark/50 px-4 py-3 text-center text-xs text-ink-soft">
          This trip is closed. Reopen it from settings to edit expenses.
        </p>
      ) : null}
      <div className="flex justify-center sm:hidden">
        <Button onClick={onAdd} className="w-full max-w-xs">
          <Plus className="size-4" /> Add expense
        </Button>
      </div>
      {state.expenses.length === 0 ? null : (
        <p className="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-ink-soft">
          <Receipt className="size-3" /> Totals are stored in paise, so they never drift.
        </p>
      )}
    </div>
  );
}
