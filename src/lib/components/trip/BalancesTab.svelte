<script lang="ts">
  import {
    ArrowRight,
    BadgeCheck,
    CheckCircle2,
    Clock,
    Copy,
    HandCoins,
    Smartphone,
    Wallet,
  } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import { copyText } from "$lib/client";
  import { formatDateTime } from "$lib/format";
  import { formatMoney } from "$lib/money";
  import type { StateTransfer, TripState } from "$lib/types";
  import {
    buildUpiPaymentLink,
    clearPendingPayment,
    readPendingPayment,
    rememberPendingPayment,
    type PendingUpiPayment,
  } from "$lib/upi";
  import { cn } from "$lib/utils";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Card from "$lib/components/Card.svelte";
  import EmptyState from "$lib/components/EmptyState.svelte";
  import PaymentDialog from "$lib/components/trip/PaymentDialog.svelte";
  import { memberMap, shortName } from "$lib/components/trip/utils";

  let {
    tripState,
    refresh,
  }: {
    tripState: TripState;
    refresh: () => Promise<unknown>;
  } = $props();

  let paymentOpen = $state(false);
  let preset = $state<StateTransfer | null>(null);
  let pending = $state<PendingUpiPayment | null>(null);

  const members = $derived(memberMap(tripState));
  const rows = $derived([...tripState.balances].sort((a, b) => b.netMinor - a.netMinor));
  const allSettled = $derived(tripState.balances.every((row) => row.netMinor === 0));
  const totalPayments = $derived(
    tripState.payments.reduce((acc, row) => acc + row.amountMinor, 0),
  );
  const myNet = $derived(
    tripState.balances.find((row) => row.memberId === tripState.me.memberId)?.netMinor ?? 0,
  );
  const pendingFrom = $derived.by(() => {
    if (!pending) return null;
    return tripState.members.find((member) => member.id === pending?.fromMemberId) ?? null;
  });
  const pendingTo = $derived.by(() => {
    if (!pending) return null;
    return tripState.members.find((member) => member.id === pending?.toMemberId) ?? null;
  });

  onMount(() => {
    checkPending();
    const onFocus = () => checkPending();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  });

  function checkPending() {
    const stored = readPendingPayment(tripState.trip.id);
    const valid =
      stored &&
      stored.fromMemberId === tripState.me.memberId &&
      tripState.trip.status === "active" &&
      tripState.me.isActive &&
      tripState.members.some((member) => member.id === stored.fromMemberId) &&
      tripState.members.some((member) => member.id === stored.toMemberId);

    if (!valid) {
      if (stored) clearPendingPayment(tripState.trip.id);
      pending = null;
      return;
    }

    pending = stored;
  }

  function startUpiPayment(transfer: StateTransfer) {
    const payment: PendingUpiPayment = {
      tripId: tripState.trip.id,
      fromMemberId: transfer.fromMemberId,
      toMemberId: transfer.toMemberId,
      amountMinor: transfer.amountMinor,
      createdAt: Date.now(),
    };
    rememberPendingPayment(payment);
    pending = payment;
  }

  function markPendingPaid() {
    if (!pending) return;
    preset = {
      fromMemberId: pending.fromMemberId,
      toMemberId: pending.toMemberId,
      amountMinor: pending.amountMinor,
    };
    paymentOpen = true;
  }

  function dismissPending() {
    clearPendingPayment(tripState.trip.id);
    pending = null;
  }

  async function onPaymentSaved() {
    clearPendingPayment(tripState.trip.id);
    pending = null;
    await refresh();
  }

  async function copyUpi(upiId: string) {
    try {
      await copyText(upiId);
      toast.success("UPI ID copied");
    } catch {
      toast.error("Could not copy the UPI ID");
    }
  }

  function openPayment(transfer?: StateTransfer) {
    preset = transfer ?? null;
    paymentOpen = true;
  }

  async function copyPlan() {
    const lines = tripState.settlement.map(
      (transfer) =>
        `${tripState.members.find((m) => m.id === transfer.fromMemberId)?.name} → ${tripState.members.find((m) => m.id === transfer.toMemberId)?.name}: ${formatMoney(transfer.amountMinor, tripState.trip.currency)}`,
    );
    try {
      await copyText(`Settlement for ${tripState.trip.name}\n${lines.join("\n")}`);
      toast.success("Settlement copied");
    } catch {
      toast.error("Could not copy");
    }
  }
</script>

<div class="space-y-5">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="font-display text-3xl leading-tight">Balances</h2>
    </div>
    <Button variant="secondary" onclick={() => openPayment()} class="hidden sm:inline-flex">
      <HandCoins class="size-4" /> Mark paid
    </Button>
  </div>

  {#if pending && pendingFrom && pendingTo}
    <div
      class="flex flex-wrap items-center gap-3 rounded-2xl border border-teal/25 bg-teal-soft/60 p-3.5"
    >
      <span class="grid size-9 shrink-0 place-items-center rounded-full bg-white text-teal">
        <Smartphone class="size-4" />
      </span>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-teal-dark">Did your UPI payment go through?</p>
        <p class="truncate text-[11px] text-teal-dark/70">
          {formatMoney(pending.amountMinor, tripState.trip.currency)} to {pendingTo.name}
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-1.5">
        <Button size="sm" variant="ghost" onclick={dismissPending} class="h-8 text-[11px]">
          Dismiss
        </Button>
        <Button size="sm" onclick={markPendingPaid} class="h-8 text-[11px]">
          Mark paid
        </Button>
      </div>
    </div>
  {/if}

  <div class="grid gap-3 sm:grid-cols-3">
    <Card class="p-4">
      <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">Trip spend</p>
      <p class="mt-1 text-xl font-semibold tabular-nums">
        {formatMoney(tripState.totals.totalMinor, tripState.trip.currency)}
      </p>
    </Card>
    <Card class="p-4">
      <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
        Already settled
      </p>
      <p class="mt-1 text-xl font-semibold tabular-nums text-teal">
        {formatMoney(totalPayments, tripState.trip.currency)}
      </p>
    </Card>
    <Card class="p-4">
      <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
        Transfers to clear
      </p>
      <p class="mt-1 text-xl font-semibold tabular-nums text-coral">
        {tripState.settlement.length}
      </p>
    </Card>
  </div>

  <Card class="overflow-hidden">
    <div class="flex items-center justify-between border-b border-line px-4 py-3">
      <h3 class="text-sm font-semibold">Everyone's position</h3>
      <span class="text-[10px] uppercase tracking-wide text-ink-soft">
        net = paid − consumed
      </span>
    </div>
    <div class="divide-y divide-line">
      {#each rows as row (row.memberId)}
        {@const member = members.get(row.memberId)}
        {#if member}
          {@const positive = row.netMinor > 0}
          {@const settled = row.netMinor === 0}
          <div class="flex items-center gap-3 px-4 py-3">
            <Avatar name={member.name} color={member.avatarColor} size="md" class="shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="truncate text-sm font-semibold">{member.name}</p>
                {#if member.id === tripState.me.memberId}<Badge tone="teal">You</Badge>{/if}
                {#if member.role === "admin"}<Badge>Admin</Badge>{/if}
                {#if member.leftAt}<Badge tone="coral">Left</Badge>{/if}
              </div>
              <p class="mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-ink-soft">
                <span>paid {formatMoney(row.paidMinor, tripState.trip.currency)}</span>
                <span>·</span>
                <span>used {formatMoney(row.consumedMinor, tripState.trip.currency)}</span>
                {#if row.settledMinor !== 0}
                  <span>·</span>
                  <span>
                    payments {row.settledMinor > 0 ? "+" : ""}{formatMoney(
                      row.settledMinor,
                      tripState.trip.currency,
                    )}
                  </span>
                {/if}
              </p>
            </div>
            <div class="shrink-0 text-right">
              <p
                class={cn(
                  "text-sm font-semibold tabular-nums",
                  settled
                    ? "m3-balance-settled"
                    : positive
                      ? "m3-balance-owed"
                      : "m3-balance-owe",
                )}
              >
                {settled
                  ? "settled"
                  : `${positive ? "+" : "−"}${formatMoney(Math.abs(row.netMinor), tripState.trip.currency)}`}
              </p>
              <p class="text-[10px] text-ink-soft">
                {settled ? "all square" : positive ? "gets back" : "owes"}
              </p>
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </Card>

  <section>
    <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="flex items-center gap-2 text-sm font-semibold">
          <Wallet class="size-4 text-teal" /> The shortest way to settle
        </h3>
      </div>
      {#if tripState.settlement.length > 0}
        <Button size="sm" variant="ghost" onclick={copyPlan}>
          <Copy class="size-3.5" /> Copy plan
        </Button>
      {/if}
    </div>

    {#if myNet > 0 && !tripState.me.upiId}
      <p class="mb-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
        <Smartphone class="mt-0.5 size-3 shrink-0 text-teal" />
        Add your UPI ID in your profile so people can pay you in one tap.
      </p>
    {/if}

    {#if allSettled || tripState.settlement.length === 0}
      <div class="flex items-center gap-3 rounded-2xl border border-teal/20 bg-teal-soft/60 px-4 py-5">
        <span class="grid size-10 place-items-center rounded-full bg-white text-teal">
          <BadgeCheck class="size-5" />
        </span>
        <div>
          <p class="text-sm font-semibold text-teal-dark">Everyone is square</p>
          <p class="text-xs text-teal-dark/70">No payments left. The trip is fully settled.</p>
        </div>
      </div>
    {:else}
      <div class="grid gap-2.5 sm:grid-cols-2">
        {#each tripState.settlement as transfer, index (index)}
          {@const from = members.get(transfer.fromMemberId)}
          {@const to = members.get(transfer.toMemberId)}
          {#if from && to}
            {@const payeeUpiId = to.upiId}
            {@const isPayer = from.id === tripState.me.memberId}
            {@const canPay =
              isPayer &&
              tripState.trip.status === "active" &&
              tripState.me.isActive &&
              tripState.trip.currency === "INR"}
            <div class="rounded-2xl border border-line bg-white p-3.5">
              <div class="flex items-center gap-2">
                <Avatar name={from.name} color={from.avatarColor} size="sm" />
                <div class="min-w-0 flex-1">
                  <p class="flex items-center gap-1.5 text-sm font-medium">
                    <span class="truncate">{shortName(from.name)}</span>
                    <ArrowRight class="size-3.5 shrink-0 text-ink-soft" />
                    <span class="truncate">{shortName(to.name)}</span>
                  </p>
                  <p class="text-[10px] text-ink-soft">
                    {from.id === tripState.me.memberId
                      ? "You pay"
                      : to.id === tripState.me.memberId
                        ? "You receive"
                        : "Transfer"}
                  </p>
                </div>
                <Avatar name={to.name} color={to.avatarColor} size="sm" />
              </div>
              <div class="mt-3 flex flex-wrap items-end justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-lg font-semibold tabular-nums">
                    {formatMoney(transfer.amountMinor, tripState.trip.currency)}
                  </p>
                  {#if canPay && payeeUpiId}
                    <p class="mt-0.5 flex items-center gap-1 text-[10px] text-ink-soft">
                      <span class="truncate">UPI · {payeeUpiId}</span>
                      <button
                        type="button"
                        onclick={() => copyUpi(payeeUpiId)}
                        class="shrink-0 rounded p-0.5 transition hover:bg-sand hover:text-ink"
                        aria-label="Copy UPI ID"
                        title="Copy UPI ID"
                      >
                        <Copy class="size-3" />
                      </button>
                    </p>
                  {:else if canPay}
                    <p class="mt-0.5 text-[10px] text-ink-soft">
                      Ask {shortName(to.name)} to add a UPI ID in their profile.
                    </p>
                  {/if}
                </div>
                <div class="flex shrink-0 items-center gap-1.5">
                  {#if canPay && payeeUpiId}
                    <a
                      href={buildUpiPaymentLink({
                        upiId: payeeUpiId,
                        payeeName: to.name,
                        amountMinor: transfer.amountMinor,
                        currency: tripState.trip.currency,
                        note: `TripSplit · ${tripState.trip.name}`,
                      })}
                      onclick={() => startUpiPayment(transfer)}
                      class="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-medium text-on-primary shadow-sm shadow-primary/20 transition hover:brightness-110"
                      title={`Pay ${to.name} via UPI`}
                    >
                      <Smartphone class="size-3.5" /> Pay via UPI
                    </a>
                  {/if}
                  <Button
                    size="sm"
                    variant={isPayer && !(canPay && payeeUpiId) ? "primary" : "secondary"}
                    onclick={() => openPayment(transfer)}
                    class="h-8"
                  >
                    <CheckCircle2 class="size-3.5" /> {isPayer ? "Mark paid" : "Record"}
                  </Button>
                </div>
              </div>
            </div>
          {/if}
        {/each}
      </div>
    {/if}
  </section>

  <section>
    <div class="mb-2.5 flex items-center justify-between">
      <h3 class="flex items-center gap-2 text-sm font-semibold">
        <Clock class="size-4 text-ink-soft" /> Payment history
      </h3>
      <Button size="sm" variant="ghost" onclick={() => openPayment()} class="sm:hidden">
        <HandCoins class="size-3.5" /> Add
      </Button>
    </div>
    {#if tripState.payments.length === 0}
      <EmptyState
        emoji="🤝"
        title="No payments marked yet"
        body="When someone actually sends money, mark it as paid here so the balances stay honest."
      >
        {#snippet action()}
          <Button onclick={() => openPayment()} variant="secondary">Mark paid</Button>
        {/snippet}
      </EmptyState>
    {:else}
      <Card class="divide-y divide-line">
        {#each tripState.payments as payment (payment.id)}
          {@const from = members.get(payment.fromMemberId)}
          {@const to = members.get(payment.toMemberId)}
          <div class="flex items-center gap-3 px-4 py-2.5 text-sm">
            <span class="grid size-8 place-items-center rounded-full m3-balance-owed-bg m3-balance-owed">
              <CheckCircle2 class="size-4" />
            </span>
            <p class="min-w-0 flex-1 truncate text-xs text-ink-soft">
              <span class="font-medium text-ink">{from?.name ?? "Someone"}</span>
              {" "}paid <span class="font-medium text-ink">{to?.name ?? "someone"}</span>
              <span class="block text-[10px]">{formatDateTime(payment.createdAt)}</span>
            </p>
            <p class="shrink-0 text-sm font-semibold tabular-nums">
              {formatMoney(payment.amountMinor, tripState.trip.currency)}
            </p>
          </div>
        {/each}
      </Card>
    {/if}
  </section>

  <div class="flex justify-center sm:hidden">
    <Button onclick={() => openPayment()} class="w-full max-w-xs">
      <HandCoins class="size-4" /> Mark paid
    </Button>
  </div>

  <PaymentDialog
    open={paymentOpen}
    onClose={() => (paymentOpen = false)}
    {tripState}
    {preset}
    onSaved={onPaymentSaved}
  />
</div>
