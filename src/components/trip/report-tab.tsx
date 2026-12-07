"use client";

import { useMemo } from "react";
import {
  ArrowRight,
  Download,
  FileText,
  MapPin,
  Printer,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";
import { formatDate, dayLabel, relativeDayLabel } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { CATEGORY_META, type ExpenseCategory, type TripState } from "@/lib/types";
import { Avatar, Badge, Button, Card } from "@/components/ui";
import { DayBars, Donut, HorizontalBars } from "@/components/trip/charts";
import { memberMap, shortName } from "@/components/trip/utils";

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function ReportTab({
  state,
  onOpenSettings,
}: {
  state: TripState;
  onOpenSettings: () => void;
}) {
  const members = useMemo(() => memberMap(state), [state]);
  const average =
    state.members.length > 0 ? Math.round(state.totals.totalMinor / state.members.length) : 0;
  const biggest = [...state.expenses].sort((a, b) => b.amountMinor - a.amountMinor)[0];
  const topCategory = [...state.totals.perCategory].sort((a, b) => b.amountMinor - a.amountMinor)[0];

  function downloadCsv() {
    const header = [
      "Date",
      "Title",
      "Category",
      "Amount",
      "Currency",
      "Paid by",
      "Split",
      "Shares",
      "Notes",
    ];
    const rows = state.expenses.map((expense) => [
      new Date(expense.spentAt).toISOString(),
      expense.title,
      expense.category,
      (expense.amountMinor / 100).toFixed(2),
      state.trip.currency,
      members.get(expense.paidByMemberId)?.name ?? "",
      expense.splitType,
      expense.shares
        .map(
          (share) =>
            `${members.get(share.memberId)?.name ?? share.memberId}:${(share.shareMinor / 100).toFixed(2)}`,
        )
        .join(" | "),
      expense.notes ?? "",
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${state.trip.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-expenses.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl leading-tight">Trip report</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {state.trip.status === "closed"
              ? "Final numbers for the group."
              : "An interim snapshot — close the trip when everyone is done."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={downloadCsv} className="h-9 px-3 text-xs">
            <Download className="size-3.5" /> CSV
          </Button>
          <Button variant="secondary" onClick={() => window.print()} className="h-9 px-3 text-xs">
            <Printer className="size-3.5" /> Print / PDF
          </Button>
          {state.trip.status === "active" && state.me.role === "admin" ? (
            <Button onClick={onOpenSettings} className="h-9 px-3 text-xs">
              <FileText className="size-3.5" /> Finalise
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-4 print:space-y-3">
        <Card className="print-card overflow-hidden">
          <div className="bg-ink px-5 py-5 text-white sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                  TripSplit report
                </p>
                <h3 className="mt-1 font-display text-3xl leading-tight">{state.trip.name}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
                  <MapPin className="size-3.5" /> {state.stops.map((stop) => stop.name).join(" → ")}
                </p>
              </div>
              <Badge tone={state.trip.status === "closed" ? "coral" : "green"}>
                {state.trip.status === "closed" ? "Final" : "Interim"}
              </Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-white/60">
              <span>{formatDate(state.trip.startDate)} – {formatDate(state.trip.endDate)}</span>
              <span>{state.members.length} members</span>
              <span>{state.stops.length} stops</span>
              <span>{state.expenses.length} expenses</span>
              <span>Generated {formatDate(new Date())}</span>
            </div>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
            <div className="rounded-xl bg-sand/80 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                Total spend
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {formatMoney(state.totals.totalMinor, state.trip.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-sand/80 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                Average / person
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {formatMoney(average, state.trip.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-sand/80 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                Biggest expense
              </p>
              <p className="mt-1 truncate text-sm font-semibold">
                {biggest ? biggest.title : "—"}
              </p>
              <p className="text-xs tabular-nums text-ink-soft">
                {biggest ? formatMoney(biggest.amountMinor, state.trip.currency) : "No expenses yet"}
              </p>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="print-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">By category</h3>
              {topCategory && topCategory.amountMinor > 0 ? (
                <span className="text-[10px] text-ink-soft">
                  Top: {CATEGORY_META[topCategory.category].label}
                </span>
              ) : null}
            </div>
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
              <Donut
                size={150}
                thickness={20}
                data={(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((key) => ({
                  label: CATEGORY_META[key].label,
                  value:
                    state.totals.perCategory.find((row) => row.category === key)?.amountMinor ?? 0,
                  color: CATEGORY_META[key].color,
                }))}
                centerValue={formatMoney(state.totals.totalMinor, state.trip.currency)}
                centerLabel="total"
              />
              <div className="w-full flex-1">
                <HorizontalBars
                  currency={state.trip.currency}
                  data={(Object.keys(CATEGORY_META) as ExpenseCategory[])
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
          </Card>

          <Card className="print-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">By day</h3>
              <span className="text-[10px] text-ink-soft">
                {state.totals.perDay.length} days ·{" "}
                {formatMoney(
                  Math.round(state.totals.totalMinor / Math.max(1, state.totals.perDay.length)),
                  state.trip.currency,
                )}{" "}
                / day
              </span>
            </div>
            <DayBars
              currency={state.trip.currency}
              data={state.totals.perDay.map((row) => ({
                ...row,
                label: dayLabel(`${row.date}T12:00:00+05:30`),
              }))}
              className="mt-4 h-36"
            />
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
              <div>
                <p className="text-[10px] text-ink-soft">Highest day</p>
                <p className="font-semibold">
                  {(() => {
                    const top = [...state.totals.perDay].sort((a, b) => b.amountMinor - a.amountMinor)[0];
                    return top && top.amountMinor > 0
                      ? `${dayLabel(`${top.date}T12:00:00+05:30`)} · ${formatMoney(top.amountMinor, state.trip.currency)}`
                      : "—";
                  })()}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-ink-soft">Highest category</p>
                <p className="font-semibold">
                  {topCategory && topCategory.amountMinor > 0
                    ? `${CATEGORY_META[topCategory.category].emoji} ${CATEGORY_META[topCategory.category].label}`
                    : "—"}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Card className="print-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Users className="size-4 text-teal" /> Paid vs consumed
            </h3>
            <span className="text-[10px] uppercase tracking-wide text-ink-soft">
              net = paid − consumed + payments
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-sand/60 text-[10px] uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-2 font-semibold">Member</th>
                  <th className="px-3 py-2 text-right font-semibold">Paid</th>
                  <th className="px-3 py-2 text-right font-semibold">Consumed</th>
                  <th className="px-3 py-2 text-right font-semibold">Payments</th>
                  <th className="px-4 py-2 text-right font-semibold">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...state.balances]
                  .sort((a, b) => b.netMinor - a.netMinor)
                  .map((row) => {
                    const member = members.get(row.memberId);
                    if (!member) return null;
                    return (
                      <tr key={row.memberId}>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar name={member.name} color={member.avatarColor} size="xs" />
                            <div>
                              <p className="font-medium">
                                {member.name}
                                {member.id === state.me.memberId ? " (you)" : ""}
                              </p>
                              <p className="text-[9px] text-ink-soft">
                                joined {formatDate(member.joinedAt)}
                                {member.leftAt ? ` · left ${formatDate(member.leftAt)}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatMoney(row.paidMinor, state.trip.currency)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatMoney(row.consumedMinor, state.trip.currency)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-ink-soft">
                          {row.settledMinor === 0
                            ? "—"
                            : `${row.settledMinor > 0 ? "+" : "−"}${formatMoney(Math.abs(row.settledMinor), state.trip.currency)}`}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                            row.netMinor > 0
                              ? "text-teal"
                              : row.netMinor < 0
                                ? "text-coral"
                                : "text-ink-soft"
                          }`}
                        >
                          {row.netMinor === 0
                            ? "settled"
                            : `${row.netMinor > 0 ? "+" : "−"}${formatMoney(Math.abs(row.netMinor), state.trip.currency)}`}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="print-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Wallet className="size-4 text-coral" /> Settlement plan
              </h3>
              <span className="text-[10px] text-ink-soft">
                {state.settlement.length} payment{state.settlement.length === 1 ? "" : "s"}
              </span>
            </div>
            {state.settlement.length === 0 ? (
              <p className="mt-3 rounded-xl bg-teal-soft/60 px-3 py-3 text-xs text-teal-dark">
                Everyone is square. Nothing left to pay.
              </p>
            ) : (
              <div className="mt-3 space-y-1.5">
                {state.settlement.map((transfer, index) => {
                  const from = members.get(transfer.fromMemberId);
                  const to = members.get(transfer.toMemberId);
                  return (
                    <div
                      key={`${transfer.fromMemberId}-${transfer.toMemberId}-${index}`}
                      className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Avatar
                          name={from?.name ?? "?"}
                          color={from?.avatarColor ?? "teal"}
                          size="xs"
                        />
                        <span className="truncate font-medium">{shortName(from?.name ?? "Someone")}</span>
                        <ArrowRight className="size-3 shrink-0 text-ink-soft" />
                        <Avatar
                          name={to?.name ?? "?"}
                          color={to?.avatarColor ?? "teal"}
                          size="xs"
                        />
                        <span className="truncate font-medium">{shortName(to?.name ?? "someone")}</span>
                      </span>
                      <span className="ml-2 shrink-0 font-semibold tabular-nums">
                        {formatMoney(transfer.amountMinor, state.trip.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-soft">
              <Receipt className="mt-0.5 size-3 shrink-0" />
              The minimum number of transactions is computed with an exact optimisation over
              final balances, not a greedy shortcut.
            </p>
          </Card>

          <Card className="print-card p-4 sm:p-5">
            <h3 className="text-sm font-semibold">Expense log</h3>
            <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1 print:max-h-none">
              {[...state.expenses]
                .sort((a, b) => +new Date(a.spentAt) - +new Date(b.spentAt))
                .map((expense) => (
                  <div key={expense.id} className="flex items-center gap-2 text-[11px]">
                    <span className="w-9 shrink-0 tabular-nums text-ink-soft">
                      {relativeDayLabel(expense.spentAt, state.trip.startDate).replace("Day ", "D")}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {CATEGORY_META[expense.category].emoji} {expense.title}
                    </span>
                    <span className="shrink-0 text-ink-soft">
                      {shortName(members.get(expense.paidByMemberId)?.name ?? "")}
                    </span>
                    <span className="w-16 shrink-0 text-right font-semibold tabular-nums">
                      {formatMoney(expense.amountMinor, state.trip.currency)}
                    </span>
                  </div>
                ))}
              {state.expenses.length === 0 ? (
                <p className="text-xs text-ink-soft">No expenses were logged.</p>
              ) : null}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                Total
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {formatMoney(state.totals.totalMinor, state.trip.currency)}
              </span>
            </div>
          </Card>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-line bg-white/60 px-4 py-3 text-[10px] text-ink-soft sm:flex-row print:border-0 print:bg-transparent">
          <span>
            {state.trip.name} · {formatDate(state.trip.startDate)} – {formatDate(state.trip.endDate)}
          </span>
          <span>
            Generated by TripSplit · all amounts in {state.trip.currency} · every rupee accounted for
          </span>
        </div>
      </div>
    </div>
  );
}
