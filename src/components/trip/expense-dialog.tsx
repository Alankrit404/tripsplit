"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CalendarClock, Check, Receipt, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { formatMoney, parseAmountToMinor } from "@/lib/money";
import { fromDateTimeInput, toDateTimeInput } from "@/lib/format";
import {
  CATEGORY_META,
  type ExpenseCategory,
  type SplitType,
  type StateExpense,
  type TripState,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, Badge, Button, Input, Label, Modal, Textarea } from "@/components/ui";
import { isMemberEligible } from "@/components/trip/utils";

function defaultSpentAt(state: TripState): string {
  const now = new Date();
  const start = new Date(`${state.trip.startDate}T09:00:00+05:30`);
  const end = new Date(`${state.trip.endDate}T21:00:00+05:30`);
  if (now >= start && now <= end) return toDateTimeInput(now);
  return toDateTimeInput(start);
}

export function ExpenseDialog({
  open,
  onClose,
  state,
  expense,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  state: TripState;
  expense?: StateExpense | null;
  onSaved: () => Promise<unknown> | unknown;
}) {
  const isAdmin = state.me.role === "admin";
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [spentAt, setSpentAt] = useState(defaultSpentAt(state));
  const [paidBy, setPaidBy] = useState(state.me.memberId);
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [participants, setParticipants] = useState<string[]>([]);
  const [exact, setExact] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const lastOpen = useRef(false);

  useEffect(() => {
    if (open && !lastOpen.current) {
      lastOpen.current = true;
      if (expense) {
        setTitle(expense.title);
        setAmount((expense.amountMinor / 100).toString());
        setCategory(expense.category);
        setSpentAt(toDateTimeInput(expense.spentAt));
        setPaidBy(expense.paidByMemberId);
        setSplitType(expense.splitType);
        setParticipants(expense.shares.map((share) => share.memberId));
        setExact(
          Object.fromEntries(
            expense.shares.map((share) => [share.memberId, (share.shareMinor / 100).toString()]),
          ),
        );
        setNotes(expense.notes ?? "");
      } else {
        const at = defaultSpentAt(state);
        const initialDate = new Date(fromDateTimeInput(at));
        setTitle("");
        setAmount("");
        setCategory("food");
        setSpentAt(at);
        setPaidBy(state.me.memberId);
        setSplitType("equal");
        setParticipants(
          state.members.filter((member) => isMemberEligible(member, initialDate)).map((member) => member.id),
        );
        setExact({});
        setNotes("");
      }
      setSaving(false);
    }
    if (!open) lastOpen.current = false;
  }, [open, expense, state]);

  const spentDate = useMemo(() => new Date(fromDateTimeInput(spentAt) || spentAt), [spentAt]);
  const eligibleIds = useMemo(
    () =>
      new Set(
        state.members
          .filter((member) => !Number.isNaN(spentDate.getTime()) && isMemberEligible(member, spentDate))
          .map((member) => member.id),
      ),
    [state.members, spentDate],
  );

  const inTripRange = useMemo(() => {
    if (Number.isNaN(spentDate.getTime())) return true;
    const start = new Date(`${state.trip.startDate}T00:00:00+05:30`).getTime();
    const end = new Date(`${state.trip.endDate}T23:59:59+05:30`).getTime();
    return spentDate.getTime() >= start && spentDate.getTime() <= end;
  }, [spentDate, state.trip.startDate, state.trip.endDate]);

  const amountMinor = useMemo(() => {
    try {
      return parseAmountToMinor(amount);
    } catch {
      return 0;
    }
  }, [amount]);

  const exactTotal = useMemo(
    () =>
      participants.reduce((acc, id) => {
        try {
          return acc + parseAmountToMinor(exact[id] ?? "0");
        } catch {
          return acc;
        }
      }, 0),
    [participants, exact],
  );

  const overrideIds = participants.filter((id) => !eligibleIds.has(id));

  function changeSpentAt(next: string) {
    setSpentAt(next);
    const date = new Date(fromDateTimeInput(next) || next);
    if (Number.isNaN(date.getTime())) return;
    setParticipants(
      state.members.filter((member) => isMemberEligible(member, date)).map((member) => member.id),
    );
    setExact({});
  }

  function toggleParticipant(memberId: string) {
    setParticipants((current) =>
      current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId],
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    let minor = 0;
    try {
      minor = parseAmountToMinor(amount);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enter a valid amount");
      return;
    }
    if (participants.length === 0) {
      toast.error("Pick at least one person to share this expense");
      return;
    }
    if (splitType === "exact") {
      const missing = participants.filter((id) => !exact[id]?.trim());
      if (missing.length > 0) {
        toast.error("Add an exact amount for every selected person");
        return;
      }
      if (exactTotal !== minor) {
        toast.error(
          `Exact shares add up to ${formatMoney(exactTotal, state.trip.currency)}, but the expense is ${formatMoney(minor, state.trip.currency)}`,
        );
        return;
      }
    }
    if (!inTripRange) {
      const proceed = window.confirm(
        "This date is outside the trip dates. Add the expense anyway?",
      );
      if (!proceed) return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        amount,
        category,
        spentAt: fromDateTimeInput(spentAt),
        paidByMemberId: paidBy,
        splitType,
        participantIds: participants,
        exactShares:
          splitType === "exact"
            ? participants.map((memberId) => ({ memberId, amount: exact[memberId] ?? "0" }))
            : undefined,
        overrides: overrideIds,
        notes: notes.trim() || null,
      };

      if (expense) {
        await api(`/api/trips/${state.trip.id}/expenses/${expense.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Expense updated");
      } else {
        await api(`/api/trips/${state.trip.id}/expenses`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Expense added");
      }
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the expense");
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={expense ? "Edit expense" : "Add an expense"}
      description={
        expense
          ? "Changes update everyone's balance instantly."
          : "Log what was spent. Everyone eligible for that date is included by default."
      }
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-xs text-ink-soft sm:block">
            {participants.length} {participants.length === 1 ? "person" : "people"} sharing
            {amountMinor > 0 ? ` · ${formatMoney(Math.floor(amountMinor / participants.length), state.trip.currency)} each` : ""}
          </p>
          <div className="flex flex-1 justify-end gap-2 sm:flex-none">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="expense-form" loading={saving}>
              <Check className="size-4" /> {expense ? "Save changes" : "Add expense"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="expense-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <Label htmlFor="expense-title">What was it?</Label>
            <Input
              id="expense-title"
              required
              maxLength={80}
              placeholder="Dinner at Chokhi Dhani"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="expense-amount">Amount ({state.trip.currency})</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-soft">
                {state.trip.currency === "INR" ? "₹" : state.trip.currency}
              </span>
              <Input
                id="expense-amount"
                required
                inputMode="decimal"
                placeholder="2,400"
                className="pl-10 text-lg font-semibold tabular-nums"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
          </div>
        </div>

        <div>
          <Label>Category</Label>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((key) => {
              const meta = CATEGORY_META[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition",
                    category === key
                      ? "border-teal bg-teal-soft text-teal-dark"
                      : "border-line bg-white text-ink-soft hover:border-ink/20",
                  )}
                >
                  <span>{meta.emoji}</span> {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="spent-at">
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-3.5" /> When
              </span>
            </Label>
            <Input
              id="spent-at"
              type="datetime-local"
              required
              value={spentAt}
              onChange={(event) => changeSpentAt(event.target.value)}
            />
            {!inTripRange ? (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
                <AlertTriangle className="size-3" /> Outside the trip dates
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="paid-by">Paid by</Label>
            <select
              id="paid-by"
              value={paidBy}
              onChange={(event) => setPaidBy(event.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-line bg-white px-3.5 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
            >
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                  {member.leftAt ? " (left)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label className="mb-0">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5" /> Split between
              </span>
            </Label>
            <div className="mb-1.5 flex rounded-lg bg-sand-dark p-0.5 text-[11px] font-semibold">
              {(["equal", "exact"] as SplitType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSplitType(type)}
                  className={cn(
                    "rounded-md px-2.5 py-1 capitalize transition",
                    splitType === type ? "bg-white text-ink shadow-sm" : "text-ink-soft",
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {state.members.map((member) => {
              const eligible = eligibleIds.has(member.id);
              const checked = participants.includes(member.id);
              const reason = !eligible
                ? member.leftAt && new Date(member.leftAt) < spentDate
                  ? `Left ${new Date(member.leftAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
                  : `Joined ${new Date(member.joinedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
                : null;
              return (
                <label
                  key={member.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition",
                    checked ? "bg-teal-soft/35" : "hover:bg-sand/60",
                    !eligible && !isAdmin && "cursor-not-allowed opacity-55",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!eligible && !isAdmin}
                    onChange={() => toggleParticipant(member.id)}
                    className="size-4 accent-teal"
                  />
                  <Avatar name={member.name} color={member.avatarColor} size="xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">
                      {member.name}
                    </span>
                    {reason ? (
                      <span className="flex items-center gap-1 text-[10px] text-amber-700">
                        <AlertTriangle className="size-2.5" /> {reason} · not eligible
                      </span>
                    ) : (
                      <span className="text-[10px] text-ink-soft">On the trip</span>
                    )}
                  </span>
                  {!eligible && isAdmin && checked ? (
                    <Badge tone="gold">Admin override</Badge>
                  ) : null}
                  {splitType === "exact" && checked ? (
                    <span className="w-24">
                      <Input
                        aria-label={`Exact share for ${member.name}`}
                        inputMode="decimal"
                        placeholder="0"
                        value={exact[member.id] ?? ""}
                        onChange={(event) =>
                          setExact((current) => ({ ...current, [member.id]: event.target.value }))
                        }
                        onClick={(event) => event.preventDefault()}
                        className="h-9 text-right text-sm tabular-nums"
                      />
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>

          {splitType === "exact" ? (
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-ink-soft">Exact total</span>
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  exactTotal === amountMinor && amountMinor > 0 ? "text-teal" : "text-coral",
                )}
              >
                {formatMoney(exactTotal, state.trip.currency)} /{" "}
                {formatMoney(amountMinor, state.trip.currency)}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-ink-soft">
              Equal splits round to the paisa — the first people in the list absorb
              the extra paisa, so the total always matches exactly.
            </p>
          )}

          {overrideIds.length > 0 ? (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              <AlertTriangle className="mt-0.5 size-3 shrink-0" />
              {isAdmin
                ? `${overrideIds.length} ${overrideIds.length === 1 ? "person is" : "people are"} outside their join/leave window. They will be charged because you are the admin.`
                : "Some selected people aren't eligible for this date."}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="expense-notes">
            <span className="inline-flex items-center gap-1.5">
              <Receipt className="size-3.5" /> Note (optional)
            </span>
          </Label>
          <Textarea
            id="expense-notes"
            maxLength={300}
            placeholder="Booked in advance, non-refundable…"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="min-h-16"
          />
        </div>
      </form>
    </Modal>
  );
}
