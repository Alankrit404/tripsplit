<script lang="ts">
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
  } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { copyText } from "$lib/client";
  import { dayKey, formatDate, relativeDayLabel } from "$lib/format";
  import { formatMoney } from "$lib/money";
  import { CATEGORY_META, type ExpenseCategory, type TripState } from "$lib/types";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Card from "$lib/components/Card.svelte";
  import Donut from "$lib/components/trip/Donut.svelte";
  import DayBars from "$lib/components/trip/DayBars.svelte";
  import HorizontalBars from "$lib/components/trip/HorizontalBars.svelte";
  import TripMap from "$lib/components/trip/TripMap.svelte";
  import { memberName, shortName } from "$lib/components/trip/utils";

  type TabKey = "route" | "expenses" | "balances" | "report";

  let {
    tripState,
    onAddExpense,
    onOpenMembers,
    onOpenSettings,
    onGoTo,
  }: {
    tripState: TripState;
    onAddExpense: () => void;
    onOpenMembers: () => void;
    onOpenSettings: () => void;
    onGoTo: (tab: TabKey) => void;
  } = $props();

  const myBalance = $derived(tripState.balances.find((row) => row.memberId === tripState.me.memberId));
  const myNet = $derived(myBalance?.netMinor ?? 0);
  const myPaid = $derived(myBalance?.paidMinor ?? 0);
  const activeMembers = $derived(tripState.members.filter((member) => !member.leftAt).length);
  const today = dayKey(new Date());
  const isUpcoming = $derived(today < tripState.trip.startDate);
  const isComplete = $derived(today > tripState.trip.endDate);
  const phaseLabel = $derived(
    tripState.trip.status === "closed"
      ? "Closed trip"
      : isUpcoming
        ? "Upcoming trip · pack your bags"
        : isComplete
          ? "Trip complete · settle up"
          : `Live trip · ${relativeDayLabel(new Date().toISOString(), tripState.trip.startDate)}`,
  );
  const nextStop = $derived(
    tripState.stops.find((stop) => {
      if (!stop.arriveAt) return false;
      return new Date(stop.arriveAt).getTime() > Date.now();
    }),
  );
  const routeLine = $derived(tripState.stops.map((stop) => stop.name).join(" → "));
  const categoryRows = $derived(
    (Object.keys(CATEGORY_META) as ExpenseCategory[]).map((key) => ({
      label: CATEGORY_META[key].label,
      value: tripState.totals.perCategory.find((row) => row.category === key)?.amountMinor ?? 0,
      color: CATEGORY_META[key].color,
    })),
  );

  async function share() {
    const url = `${window.location.origin}/join?code=${tripState.trip.joinCode}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: tripState.trip.name,
          text: `Join ${tripState.trip.name} on TripSplit`,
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
</script>

<div class="space-y-4">
  <Card class="relative overflow-hidden border-0 bg-ink p-5 text-white sm:p-6">
    <div class="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-teal/40 blur-3xl"></div>
    <div class="pointer-events-none absolute -bottom-24 right-24 size-48 rounded-full bg-coral/20 blur-3xl"></div>
    <div class="relative">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">
            <span class="size-1.5 animate-pulse rounded-full bg-emerald-400"></span>
            {phaseLabel}
          </div>
          <h2 class="mt-1.5 font-display text-3xl leading-tight sm:text-4xl">
            {tripState.trip.name}
          </h2>
          <p class="mt-1 flex items-center gap-1.5 text-xs text-white/60">
            <MapPin class="size-3.5" /> {routeLine}
          </p>
        </div>
        <button
          type="button"
          onclick={share}
          class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
        >
          <Copy class="size-3.5" /> Invite
        </button>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/70">
        <span class="inline-flex items-center gap-1.5">
          <CalendarDays class="size-3.5" /> {formatDate(tripState.trip.startDate)} –{" "}
          {formatDate(tripState.trip.endDate)}
        </span>
        <button
          type="button"
          onclick={onOpenMembers}
          class="inline-flex items-center gap-1.5 transition hover:text-white"
        >
          <Users class="size-3.5" /> {activeMembers} on the trip
          {tripState.members.length !== activeMembers ? ` · ${tripState.members.length} total` : ""}
        </button>
        {#if tripState.trip.status === "closed"}
          <Badge tone="coral">Final report ready</Badge>
        {/if}
      </div>

      <div class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div class="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
          <p class="text-[9px] uppercase tracking-wide text-white/50">Total spent</p>
          <p class="mt-0.5 text-lg font-semibold tabular-nums">
            {formatMoney(tripState.totals.totalMinor, tripState.trip.currency)}
          </p>
        </div>
        <div class="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
          <p class="text-[9px] uppercase tracking-wide text-white/50">
            {myNet >= 0 ? "You get back" : "You owe"}
          </p>
          <p
            class={`mt-0.5 text-lg font-semibold tabular-nums ${
              myNet >= 0 ? "text-emerald-300" : "text-coral"
            }`}
          >
            {formatMoney(Math.abs(myNet), tripState.trip.currency)}
          </p>
        </div>
        <div class="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
          <p class="text-[9px] uppercase tracking-wide text-white/50">You paid</p>
          <p class="mt-0.5 text-lg font-semibold tabular-nums">
            {formatMoney(myPaid, tripState.trip.currency)}
          </p>
        </div>
        <div class="rounded-xl bg-white/[0.07] p-3 backdrop-blur">
          <p class="text-[9px] uppercase tracking-wide text-white/50">Settle with</p>
          <p class="mt-0.5 text-lg font-semibold tabular-nums">
            {tripState.settlement.length}
            {tripState.settlement.length === 1 ? "transfer" : "transfers"}
          </p>
        </div>
      </div>
    </div>
  </Card>

  <div class="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
    <div class="space-y-4">
      <Card class="overflow-hidden">
        <div class="flex items-center justify-between px-4 pb-1 pt-3.5">
          <h3 class="text-sm font-semibold">The route so far</h3>
          <button
            type="button"
            onclick={() => onGoTo("route")}
            class="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
          >
            Open route <ArrowRight class="size-3.5" />
          </button>
        </div>
        <div class="px-3 pb-3 pt-2">
          <TripMap stops={tripState.stops} height={210} />
        </div>
        <div class="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line px-4 py-3">
          {#each tripState.stops as stop, index (stop.id)}
            <div class="flex shrink-0 items-center gap-1.5">
              <span
                class={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                  index === 0
                    ? "bg-teal text-white"
                    : index === tripState.stops.length - 1
                      ? "bg-coral-soft text-[#b3423a]"
                      : "bg-sand-dark text-ink-soft"
                }`}
              >
                {stop.name}
              </span>
              {#if index < tripState.stops.length - 1}
                <span class="text-[10px] text-ink-soft">→</span>
              {/if}
            </div>
          {/each}
        </div>
      </Card>

      <Card class="p-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">Where the money went</h3>
          <button
            type="button"
            onclick={() => onGoTo("report")}
            class="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
          >
            Full report <ArrowRight class="size-3.5" />
          </button>
        </div>
        {#if tripState.totals.totalMinor === 0}
          <div class="mt-3 flex items-center gap-3 rounded-xl bg-sand/70 px-3 py-4">
            <Receipt class="size-5 text-ink-soft/50" />
            <div>
              <p class="text-xs font-semibold">No spend yet</p>
              <p class="text-[11px] text-ink-soft">Add the first expense and the charts wake up.</p>
            </div>
            <Button size="sm" onclick={onAddExpense} class="ml-auto">
              <Plus class="size-3.5" /> Add
            </Button>
          </div>
        {:else}
          <div class="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Donut
              size={132}
              thickness={18}
              data={categoryRows}
              centerValue={formatMoney(tripState.totals.totalMinor, tripState.trip.currency)}
              centerLabel="total"
            />
            <div class="min-w-0 flex-1">
              <HorizontalBars
                currency={tripState.trip.currency}
                data={categoryRows.filter((row) => row.value > 0)}
              />
            </div>
          </div>
        {/if}
      </Card>

      <Card class="p-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">Recent expenses</h3>
          <button
            type="button"
            onclick={() => onGoTo("expenses")}
            class="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
          >
            All {tripState.expenses.length} <ArrowRight class="size-3.5" />
          </button>
        </div>
        {#if tripState.expenses.length === 0}
          <div class="mt-2 py-4 text-center">
            <p class="text-xs text-ink-soft">Nothing logged yet. The first chai is on the group.</p>
            <Button size="sm" onclick={onAddExpense} class="mt-2">
              <Plus class="size-3.5" /> Add an expense
            </Button>
          </div>
        {:else}
          <div class="mt-1 divide-y divide-line">
            {#each [...tripState.expenses]
              .sort((a, b) => +new Date(b.spentAt) - +new Date(a.spentAt))
              .slice(0, 4) as expense (expense.id)}
              {@const meta = CATEGORY_META[expense.category]}
              <button
                type="button"
                onclick={() => onGoTo("expenses")}
                class="flex w-full items-center gap-2.5 py-2.5 text-left"
              >
                <span class="grid size-8 place-items-center rounded-lg bg-sand-dark/70 text-sm">
                  {meta.emoji}
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-xs font-semibold">{expense.title}</span>
                  <span class="block text-[10px] text-ink-soft">
                    {shortName(memberName(tripState, expense.paidByMemberId))} paid ·{" "}
                    {relativeDayLabel(expense.spentAt, tripState.trip.startDate)}
                  </span>
                </span>
                <span class="text-xs font-semibold tabular-nums">
                  {formatMoney(expense.amountMinor, tripState.trip.currency)}
                </span>
              </button>
            {/each}
          </div>
        {/if}
      </Card>
    </div>

    <div class="space-y-4">
      <Card class="p-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">Who's on the trip</h3>
          <button
            type="button"
            onclick={onOpenMembers}
            class="text-xs font-semibold text-teal hover:underline"
          >
            Manage
          </button>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          {#each tripState.members as member (member.id)}
            <div class="flex items-center gap-1.5 rounded-full border border-line bg-sand/50 py-1 pl-1 pr-2.5">
              <Avatar name={member.name} color={member.avatarColor} size="xs" />
              <span class="text-[11px] font-medium">
                {shortName(member.name)}{member.id === tripState.me.memberId ? " (you)" : ""}
              </span>
              {#if member.role === "admin"}
                <span class="size-1.5 rounded-full bg-teal" title="Admin"></span>
              {/if}
              {#if member.leftAt}
                <span class="text-[9px] text-ink-soft">left</span>
              {/if}
            </div>
          {/each}
        </div>
        <div class="mt-3 flex items-center justify-between rounded-xl bg-sand/70 px-3 py-2.5">
          <div>
            <p class="text-[10px] uppercase tracking-wide text-ink-soft">Join code</p>
            <p class="font-mono text-sm font-bold tracking-[0.15em]">{tripState.trip.joinCode}</p>
          </div>
          <Button size="sm" variant="secondary" onclick={share} class="h-8">
            <Copy class="size-3" /> Share
          </Button>
        </div>
      </Card>

      <Card class="p-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">Settle up</h3>
          <button
            type="button"
            onclick={() => onGoTo("balances")}
            class="text-xs font-semibold text-teal hover:underline"
          >
            Balances
          </button>
        </div>
        {#if tripState.settlement.length === 0}
          <div class="mt-2 flex items-center gap-2.5 rounded-xl bg-teal-soft/60 px-3 py-3">
            <Wallet class="size-4 text-teal" />
            <p class="text-xs text-teal-dark">
              {tripState.expenses.length === 0
                ? "No expense, no debt. Add one to get started."
                : "Everyone is square. Nothing left to settle."}
            </p>
          </div>
        {:else}
          <div class="mt-2 space-y-1.5">
            {#each tripState.settlement.slice(0, 3) as transfer, index (index)}
              <div
                class="flex items-center justify-between rounded-lg bg-sand/70 px-2.5 py-2 text-[11px]"
              >
                <span class="flex min-w-0 items-center gap-1 font-medium">
                  <span class="truncate">{shortName(memberName(tripState, transfer.fromMemberId))}</span>
                  <ArrowRight class="size-3 shrink-0 text-ink-soft" />
                  <span class="truncate">{shortName(memberName(tripState, transfer.toMemberId))}</span>
                </span>
                <span class="ml-2 shrink-0 font-semibold tabular-nums">
                  {formatMoney(transfer.amountMinor, tripState.trip.currency)}
                </span>
              </div>
            {/each}
            {#if tripState.settlement.length > 3}
              <button
                type="button"
                onclick={() => onGoTo("balances")}
                class="w-full pt-1 text-[11px] font-semibold text-teal hover:underline"
              >
                +{tripState.settlement.length - 3} more transfers
              </button>
            {/if}
          </div>
        {/if}
        <div class="mt-3 flex items-center gap-2 text-[10px] text-ink-soft">
          <HandCoins class="size-3.5 text-coral" /> Minimum-payment settlement
        </div>
      </Card>

      {#if tripState.totals.perDay.length > 0 && tripState.totals.totalMinor > 0}
        <Card class="p-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold">Spend by day</h3>
            <span class="inline-flex items-center gap-1 text-[10px] text-ink-soft">
              <TrendingUp class="size-3" /> {tripState.totals.perDay.length} days
            </span>
          </div>
          <DayBars
            currency={tripState.trip.currency}
            data={tripState.totals.perDay.map((row) => ({
              ...row,
              label: new Date(`${row.date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
              }),
            }))}
            class="mt-3 h-28"
          />
        </Card>
      {/if}

      <Card class="p-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">Activity</h3>
          {#if nextStop}
            <Badge tone="teal">{nextStop.name} next</Badge>
          {:else}
            <Sparkles class="size-3.5 text-coral" />
          {/if}
        </div>
        <div class="mt-2 space-y-2.5">
          {#each tripState.activity.slice(0, 6) as entry (entry.id)}
            <div class="flex gap-2.5">
              <span class="mt-1 size-1.5 shrink-0 rounded-full bg-teal/40"></span>
              <div class="min-w-0">
                <p class="text-[11px] leading-snug text-ink">{entry.message}</p>
                <p class="text-[9px] text-ink-soft">
                  {new Date(entry.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          {/each}
          {#if tripState.activity.length === 0}
            <p class="text-xs text-ink-soft">Activity will appear here.</p>
          {/if}
        </div>
      </Card>

      <div class="rounded-2xl border border-dashed border-line p-4">
        <p class="text-[11px] font-semibold text-ink-soft">Trip settings</p>
        <p class="mt-0.5 text-[11px] leading-relaxed text-ink-soft/80">
          {tripState.me.role === "admin"
            ? "Edit dates, close the trip for the final report, or manage who is still on it."
            : "The admin controls trip dates and closing. You can still leave or rejoin."}
        </p>
        <Button size="sm" variant="secondary" onclick={onOpenSettings} class="mt-2.5 h-8">
          Open settings
        </Button>
      </div>
    </div>
  </div>
</div>
