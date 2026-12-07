"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Copy,
  HandCoins,
  Info,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { copyText } from "@/lib/client";
import { formatDateTime } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import type { StateTransfer, TripState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, Badge, Button, Card, EmptyState } from "@/components/ui";
import { memberMap, shortName } from "@/components/trip/utils";
import { PaymentDialog } from "@/components/trip/payment-dialog";

export function BalancesTab({
  state,
  refresh,
}: {
  state: TripState;
  refresh: () => Promise<unknown>;
}) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [preset, setPreset] = useState<StateTransfer | null>(null);
  const members = useMemo(() => memberMap(state), [state]);

  const rows = [...state.balances].sort((a, b) => b.netMinor - a.netMinor);
  const allSettled = state.balances.every((row) => row.netMinor === 0);
  const totalPayments = state.payments.reduce((acc, row) => acc + row.amountMinor, 0);

  function openPayment(transfer?: StateTransfer) {
    setPreset(transfer ?? null);
    setPaymentOpen(true);
  }

  async function copyPlan() {
    const lines = state.settlement.map(
      (transfer) =>
        `${state.members.find((m) => m.id === transfer.fromMemberId)?.name} → ${state.members.find((m) => m.id === transfer.toMemberId)?.name}: ${formatMoney(transfer.amountMinor, state.trip.currency)}`,
    );
    try {
      await copyText(`Settlement for ${state.trip.name}\n${lines.join("\n")}`);
      toast.success("Settlement copied");
    } catch {
      toast.error("Could not copy");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl leading-tight">Balances</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            Paid minus consumed, with recorded payments applied.
          </p>
        </div>
        <Button variant="secondary" onClick={() => openPayment()} className="hidden sm:inline-flex">
          <HandCoins className="size-4" /> Record payment
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Trip spend
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums">
            {formatMoney(state.totals.totalMinor, state.trip.currency)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Already settled
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-teal">
            {formatMoney(totalPayments, state.trip.currency)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Transfers to clear
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-coral">
            {state.settlement.length}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h3 className="text-sm font-semibold">Everyone&apos;s position</h3>
          <span className="text-[10px] uppercase tracking-wide text-ink-soft">
            net = paid − consumed
          </span>
        </div>
        <div className="divide-y divide-line">
          {rows.map((row) => {
            const member = members.get(row.memberId);
            if (!member) return null;
            const positive = row.netMinor > 0;
            const settled = row.netMinor === 0;
            return (
              <div key={row.memberId} className="flex items-center gap-3 px-4 py-3">
                <Avatar
                  name={member.name}
                  color={member.avatarColor}
                  size="md"
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-semibold">{member.name}</p>
                    {member.id === state.me.memberId ? <Badge tone="teal">You</Badge> : null}
                    {member.role === "admin" ? <Badge>Admin</Badge> : null}
                    {member.leftAt ? <Badge tone="coral">Left</Badge> : null}
                  </div>
                  <p className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-ink-soft">
                    <span>paid {formatMoney(row.paidMinor, state.trip.currency)}</span>
                    <span>·</span>
                    <span>used {formatMoney(row.consumedMinor, state.trip.currency)}</span>
                    {row.settledMinor !== 0 ? (
                      <>
                        <span>·</span>
                        <span>
                          payments {row.settledMinor > 0 ? "+" : ""}
                          {formatMoney(row.settledMinor, state.trip.currency)}
                        </span>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      settled ? "text-ink-soft" : positive ? "text-teal" : "text-coral",
                    )}
                  >
                    {settled ? "settled" : `${positive ? "+" : "−"}${formatMoney(Math.abs(row.netMinor), state.trip.currency)}`}
                  </p>
                  <p className="text-[10px] text-ink-soft">
                    {settled ? "all square" : positive ? "gets back" : "owes"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <section>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Wallet className="size-4 text-teal" /> The shortest way to settle
            </h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              {state.settlement.length === 0
                ? "Everyone is square — nothing to settle."
                : `Circular debts are collapsed: ${state.settlement.length} payment${
                    state.settlement.length === 1 ? "" : "s"
                  } clear${state.settlement.length === 1 ? "s" : ""} every balance.`}
            </p>
          </div>
          {state.settlement.length > 0 ? (
            <Button size="sm" variant="ghost" onClick={copyPlan}>
              <Copy className="size-3.5" /> Copy plan
            </Button>
          ) : null}
        </div>

        {allSettled || state.settlement.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-teal/20 bg-teal-soft/60 px-4 py-5">
            <span className="grid size-10 place-items-center rounded-full bg-white text-teal">
              <BadgeCheck className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-teal-dark">Everyone is square</p>
              <p className="text-xs text-teal-dark/70">
                No payments left. The trip is fully settled.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {state.settlement.map((transfer, index) => {
              const from = members.get(transfer.fromMemberId);
              const to = members.get(transfer.toMemberId);
              if (!from || !to) return null;
              return (
                <div
                  key={`${transfer.fromMemberId}-${transfer.toMemberId}-${index}`}
                  className="rounded-2xl border border-line bg-white p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <Avatar name={from.name} color={from.avatarColor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm font-medium">
                        <span className="truncate">{shortName(from.name)}</span>
                        <ArrowRight className="size-3.5 shrink-0 text-ink-soft" />
                        <span className="truncate">{shortName(to.name)}</span>
                      </p>
                      <p className="text-[10px] text-ink-soft">
                        {from.id === state.me.memberId
                          ? "You pay"
                          : to.id === state.me.memberId
                            ? "You receive"
                            : "Transfer"}
                      </p>
                    </div>
                    <Avatar name={to.name} color={to.avatarColor} size="sm" />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-lg font-semibold tabular-nums">
                      {formatMoney(transfer.amountMinor, state.trip.currency)}
                    </p>
                    <Button
                      size="sm"
                      variant={from.id === state.me.memberId ? "primary" : "secondary"}
                      onClick={() => openPayment(transfer)}
                      className="h-8"
                    >
                      <CheckCircle2 className="size-3.5" /> Record
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
          <Info className="mt-0.5 size-3 shrink-0" />
          The plan uses an exact minimisation over the final balances, so it may differ
          from the &quot;everyone pays the biggest creditor&quot; shortcut.
        </p>
      </section>

      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="size-4 text-ink-soft" /> Payment history
          </h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => openPayment()}
            className="sm:hidden"
          >
            <HandCoins className="size-3.5" /> Add
          </Button>
        </div>
        {state.payments.length === 0 ? (
          <EmptyState
            emoji="🤝"
            title="No payments recorded yet"
            body="When someone actually sends money, record it here so the balances stay honest."
            action={
              <Button onClick={() => openPayment()} variant="secondary">
                Record a payment
              </Button>
            }
          />
        ) : (
          <Card className="divide-y divide-line">
            {state.payments.map((payment) => {
              const from = members.get(payment.fromMemberId);
              const to = members.get(payment.toMemberId);
              return (
                <div
                  key={payment.id}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm"
                >
                  <span className="grid size-8 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="size-4" />
                  </span>
                  <p className="min-w-0 flex-1 truncate text-xs text-ink-soft">
                    <span className="font-medium text-ink">
                      {from?.name ?? "Someone"}
                    </span>{" "}
                    paid <span className="font-medium text-ink">{to?.name ?? "someone"}</span>
                    <span className="block text-[10px]">{formatDateTime(payment.createdAt)}</span>
                  </p>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatMoney(payment.amountMinor, state.trip.currency)}
                  </p>
                </div>
              );
            })}
          </Card>
        )}
      </section>

      <div className="flex justify-center sm:hidden">
        <Button onClick={() => openPayment()} className="w-full max-w-xs">
          <HandCoins className="size-4" /> Record a payment
        </Button>
      </div>

      <PaymentDialog
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        state={state}
        preset={preset}
        onSaved={refresh}
      />
    </div>
  );
}
