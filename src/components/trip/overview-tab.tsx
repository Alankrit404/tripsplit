"use client";

import {
  ArrowRight,
  CalendarDays,
  Copy,
  HandCoins,
  MapPin,
  Plus,
  Receipt,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { copyText } from "@/lib/client";
import { dayKey, formatDate, relativeDayLabel } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { CATEGORY_META, type TripState } from "@/lib/types";
import { Avatar, Badge, Button, Card } from "@/components/ui";
import { DayBars, Donut, HorizontalBars } from "@/components/trip/charts";
import { memberName, shortName } from "@/components/trip/utils";
import { TripMap } from "@/components/trip/trip-map";

export function OverviewTab({
  state,
  onAddExpense,
  onOpenMembers,
  onOpenSettings,
  onGoTo,
}: {
  state: TripState;
  onAddExpense: () => void;
  onOpenMembers: () => void;
  onOpenSettings: () => void;
  onGoTo: (tab: "route" | "expenses" | "balances" | "report") => void;
}) {
  const myBalance = state.balances.find((row) => row.memberId === state.me.memberId);
  const myNet = myBalance?.netMinor ?? 0;
  const myPaid = myBalance?.paidMinor ?? 0;
  const activeMembers = state.members.filter((member) => !member.leftAt).length;
  const today = dayKey(new Date());
  const isUpcoming = today < state.trip.startDate;
  const isComplete = today > state.trip.endDate;
  const phaseLabel =
    state.trip.status === "closed"
      ? "Closed trip"
      : isUpcoming
        ? "Upcoming trip · pack your bags"
        : isComplete
          ? "Trip complete · settle up"
          : `Live trip · ${relativeDayLabel(new Date().toISOString(), state.trip.startDate)}`;
  const nextStop = state.stops.find((stop) => {
    if (!stop.arriveAt) return false;
    return new Date(stop.arriveAt).getTime() > Date.now();
  });
  const routeLine = state.stops.map((stop) => stop.name).join(" → ");

  async function share() {
    const url = `${window.location.origin}/join?code=${state.trip.joinCode}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: state.trip.name,
          text: `Join ${state.trip.name} on TripSplit`,
          url,
        });
      } else {
        await copyText(url);
        toast.success("Join link copied");
      }
    } catch {
      try {
        await copyText(url);
        toast.success("Join link copied");
      } catch {
        toast.error("Could not share the link");
      }
    }
  }

  return (
    <div className="space-y-4">
      <Card className="relative overflow-hidden border-0 bg-ink p-5 text-white sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-teal/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-24 size-48 rounded-full bg-coral/20 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
                {phaseLabel}
              </div>
              <h2 className="mt-1.5 font-display text-3xl leading-tight sm:text-4xl">
                {state.trip.name}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
                <MapPin className="size-3.5" /> {routeLine}
              </p>
            </div>
            <button
              type="button"
              onClick={share}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <Copy className="size-3.5" /> Invite
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" /> {formatDate(state.trip.startDate)} –{" "}
              {formatDate(state.trip.endDate)}
            </span>
            <button
              type="button"
              onClick={onOpenMembers}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <Users className="size-3.5" /> {activeMembers} on the trip
              {state.members.length !== activeMembers ? ` · ${state.members.length} total` : ""}
            </button>
            {state.trip.status === "closed" ? (
              <Badge tone="coral">Final report ready</Badge>
            ) : null}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
              <p className="text-[9px] uppercase tracking-wide text-white/50">Total spent</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">
                {formatMoney(state.totals.totalMinor, state.trip.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
              <p className="text-[9px] uppercase tracking-wide text-white/50">
                {myNet >= 0 ? "You get back" : "You owe"}
              </p>
              <p
                className={`mt-0.5 text-lg font-semibold tabular-nums ${
                  myNet >= 0 ? "text-emerald-300" : "text-coral"
                }`}
              >
                {formatMoney(Math.abs(myNet), state.trip.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
              <p className="text-[9px] uppercase tracking-wide text-white/50">You paid</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">
                {formatMoney(myPaid, state.trip.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
              <p className="text-[9px] uppercase tracking-wide text-white/50">Settle with</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">
                {state.settlement.length} {state.settlement.length === 1 ? "transfer" : "transfers"}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-4 pb-1 pt-3.5">
              <h3 className="text-sm font-semibold">The route so far</h3>
              <button
                type="button"
                onClick={() => onGoTo("route")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
              >
                Open route <ArrowRight className="size-3.5" />
              </button>
            </div>
            <div className="px-3 pb-3 pt-2">
              <TripMap stops={state.stops} height={210} />
            </div>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line px-4 py-3">
              {state.stops.map((stop, index) => (
                <div key={stop.id} className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                      index === 0
                        ? "bg-teal text-white"
                        : index === state.stops.length - 1
                          ? "bg-coral-soft text-[#b3423a]"
                          : "bg-sand-dark text-ink-soft"
                    }`}
                  >
                    {stop.name}
                  </span>
                  {index < state.stops.length - 1 ? (
                    <span className="text-[10px] text-ink-soft">→</span>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Where the money went</h3>
              <button
                type="button"
                onClick={() => onGoTo("report")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
              >
                Full report <ArrowRight className="size-3.5" />
              </button>
            </div>
            {state.totals.totalMinor === 0 ? (
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-sand/70 px-3 py-4">
                <Receipt className="size-5 text-ink-soft/50" />
                <div>
                  <p className="text-xs font-semibold">No spend yet</p>
                  <p className="text-[11px] text-ink-soft">
                    Add the first expense and the charts wake up.
                  </p>
                </div>
                <Button size="sm" onClick={onAddExpense} className="ml-auto">
                  <Plus className="size-3.5" /> Add
                </Button>
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Donut
                  size={132}
                  thickness={18}
                  data={(Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[]).map((key) => ({
                    label: CATEGORY_META[key].label,
                    value:
                      state.totals.perCategory.find((row) => row.category === key)?.amountMinor ?? 0,
                    color: CATEGORY_META[key].color,
                  }))}
                  centerValue={formatMoney(state.totals.totalMinor, state.trip.currency)}
                  centerLabel="total"
                />
                <div className="min-w-0 flex-1">
                  <HorizontalBars
                    currency={state.trip.currency}
                    data={(Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[])
                      .map((key) => ({
                        label: CATEGORY_META[key].label,
                        value:
                          state.totals.perCategory.find((row) => row.category === key)?.amountMinor ?? 0,
                        color: CATEGORY_META[key].color,
                      }))
                      .filter((row) => row.value > 0)}
                  />
                </div>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recent expenses</h3>
              <button
                type="button"
                onClick={() => onGoTo("expenses")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
              >
                All {state.expenses.length} <ArrowRight className="size-3.5" />
              </button>
            </div>
            {state.expenses.length === 0 ? (
              <div className="mt-2 py-4 text-center">
                <p className="text-xs text-ink-soft">
                  Nothing logged yet. The first chai is on the group.
                </p>
                <Button size="sm" onClick={onAddExpense} className="mt-2">
                  <Plus className="size-3.5" /> Add an expense
                </Button>
              </div>
            ) : (
              <div className="mt-1 divide-y divide-line">
                {[...state.expenses]
                  .sort((a, b) => +new Date(b.spentAt) - +new Date(a.spentAt))
                  .slice(0, 4)
                  .map((expense) => {
                    const meta = CATEGORY_META[expense.category];
                    return (
                      <button
                        key={expense.id}
                        type="button"
                        onClick={() => onGoTo("expenses")}
                        className="flex w-full items-center gap-2.5 py-2.5 text-left"
                      >
                        <span className="grid size-8 place-items-center rounded-lg bg-sand-dark/70 text-sm">
                          {meta.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold">
                            {expense.title}
                          </span>
                          <span className="block text-[10px] text-ink-soft">
                            {shortName(memberName(state, expense.paidByMemberId))} paid ·{" "}
                            {relativeDayLabel(expense.spentAt, state.trip.startDate)}
                          </span>
                        </span>
                        <span className="text-xs font-semibold tabular-nums">
                          {formatMoney(expense.amountMinor, state.trip.currency)}
                        </span>
                      </button>
                    );
                  })}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Who&apos;s on the trip</h3>
              <button
                type="button"
                onClick={onOpenMembers}
                className="text-xs font-semibold text-teal hover:underline"
              >
                Manage
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-1.5 rounded-full border border-line bg-sand/50 py-1 pl-1 pr-2.5"
                >
                  <Avatar name={member.name} color={member.avatarColor} size="xs" />
                  <span className="text-[11px] font-medium">
                    {shortName(member.name)}
                    {member.id === state.me.memberId ? " (you)" : ""}
                  </span>
                  {member.role === "admin" ? (
                    <span className="size-1.5 rounded-full bg-teal" title="Admin" />
                  ) : null}
                  {member.leftAt ? (
                    <span className="text-[9px] text-ink-soft">left</span>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-sand/70 px-3 py-2.5">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-ink-soft">Join code</p>
                <p className="font-mono text-sm font-bold tracking-[0.15em]">{state.trip.joinCode}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={share} className="h-8">
                <Copy className="size-3" /> Share
              </Button>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Settle up</h3>
              <button
                type="button"
                onClick={() => onGoTo("balances")}
                className="text-xs font-semibold text-teal hover:underline"
              >
                Balances
              </button>
            </div>
            {state.settlement.length === 0 ? (
              <div className="mt-2 flex items-center gap-2.5 rounded-xl bg-teal-soft/60 px-3 py-3">
                <Wallet className="size-4 text-teal" />
                <p className="text-xs text-teal-dark">
                  {state.expenses.length === 0
                    ? "No expense, no debt. Add one to get started."
                    : "Everyone is square. Nothing left to settle."}
                </p>
              </div>
            ) : (
              <div className="mt-2 space-y-1.5">
                {state.settlement.slice(0, 3).map((transfer, index) => (
                  <div
                    key={`${transfer.fromMemberId}-${transfer.toMemberId}-${index}`}
                    className="flex items-center justify-between rounded-lg bg-sand/70 px-2.5 py-2 text-[11px]"
                  >
                    <span className="flex min-w-0 items-center gap-1 font-medium">
                      <span className="truncate">{shortName(memberName(state, transfer.fromMemberId))}</span>
                      <ArrowRight className="size-3 shrink-0 text-ink-soft" />
                      <span className="truncate">{shortName(memberName(state, transfer.toMemberId))}</span>
                    </span>
                    <span className="ml-2 shrink-0 font-semibold tabular-nums">
                      {formatMoney(transfer.amountMinor, state.trip.currency)}
                    </span>
                  </div>
                ))}
                {state.settlement.length > 3 ? (
                  <button
                    type="button"
                    onClick={() => onGoTo("balances")}
                    className="w-full pt-1 text-[11px] font-semibold text-teal hover:underline"
                  >
                    +{state.settlement.length - 3} more transfers
                  </button>
                ) : null}
              </div>
            )}
            <div className="mt-3 flex items-center gap-2 text-[10px] text-ink-soft">
              <HandCoins className="size-3.5 text-coral" /> Minimum-payment settlement
            </div>
          </Card>

          {state.totals.perDay.length > 0 && state.totals.totalMinor > 0 ? (
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Spend by day</h3>
                <span className="inline-flex items-center gap-1 text-[10px] text-ink-soft">
                  <TrendingUp className="size-3" /> {state.totals.perDay.length} days
                </span>
              </div>
              <DayBars
                currency={state.trip.currency}
                data={state.totals.perDay.map((row) => ({
                  ...row,
                  label: new Date(`${row.date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  }),
                }))}
                className="mt-3 h-28"
              />
            </Card>
          ) : null}

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Activity</h3>
              {nextStop ? (
                <Badge tone="teal">{nextStop.name} next</Badge>
              ) : (
                <Sparkles className="size-3.5 text-coral" />
              )}
            </div>
            <div className="mt-2 space-y-2.5">
              {state.activity.slice(0, 6).map((entry) => (
                <div key={entry.id} className="flex gap-2.5">
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-teal/40" />
                  <div className="min-w-0">
                    <p className="text-[11px] leading-snug text-ink">{entry.message}</p>
                    <p className="text-[9px] text-ink-soft">
                      {new Date(entry.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {state.activity.length === 0 ? (
                <p className="text-xs text-ink-soft">Activity will appear here.</p>
              ) : null}
            </div>
          </Card>

          <div className="rounded-2xl border border-dashed border-line p-4">
            <p className="text-[11px] font-semibold text-ink-soft">Trip settings</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft/80">
              {state.me.role === "admin"
                ? "Edit dates, close the trip for the final report, or manage who is still on it."
                : "The admin controls trip dates and closing. You can still leave or rejoin."}
            </p>
            <Button size="sm" variant="secondary" onClick={onOpenSettings} className="mt-2.5 h-8">
              Open settings
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
