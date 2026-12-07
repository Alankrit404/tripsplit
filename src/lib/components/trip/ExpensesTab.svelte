<script lang="ts">
  import { ChevronDown, Pencil, Plus, Receipt, Search, Trash2, Users } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { dayKey, formatDateTime, relativeDayLabel } from "$lib/format";
  import { formatMoney } from "$lib/money";
  import {
    CATEGORY_META,
    type ExpenseCategory,
    type StateExpense,
    type TripState,
  } from "$lib/types";
  import { cn } from "$lib/utils";
  import { inputClass } from "$lib/ui";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Card from "$lib/components/Card.svelte";
  import EmptyState from "$lib/components/EmptyState.svelte";
  import { canEditExpense, memberName, shortName } from "$lib/components/trip/utils";

  let {
    tripState,
    onAdd,
    onEdit,
    refresh,
  }: {
    tripState: TripState;
    onAdd: () => void;
    onEdit: (expense: StateExpense) => void;
    refresh: () => Promise<unknown>;
  } = $props();

  let query = $state("");
  let category = $state<ExpenseCategory | "all">("all");
  let memberFilter = $state("all");
  let expanded = $state<string | null>(null);
  let deleting = $state<string | null>(null);

  const filtered = $derived(
    tripState.expenses.filter((expense) => {
      if (category !== "all" && expense.category !== category) return false;
      if (memberFilter !== "all") {
        const involves =
          expense.paidByMemberId === memberFilter ||
          expense.shares.some((share) => share.memberId === memberFilter);
        if (!involves) return false;
      }
      if (query.trim()) {
        const needle = query.trim().toLowerCase();
        const haystack =
          `${expense.title} ${memberName(tripState, expense.paidByMemberId)} ${expense.notes ?? ""}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    }),
  );

  const groups = $derived.by(() => {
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
  });

  const visibleTotal = $derived(filtered.reduce((acc, expense) => acc + expense.amountMinor, 0));

  async function remove(expense: StateExpense) {
    if (
      !window.confirm(
        `Delete "${expense.title}" (${formatMoney(expense.amountMinor, tripState.trip.currency)})? This updates everyone's balance.`,
      )
    ) {
      return;
    }
    deleting = expense.id;
    try {
      await api(`/api/trips/${tripState.trip.id}/expenses/${expense.id}`, { method: "DELETE" });
      toast.success("Expense deleted");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the expense");
    } finally {
      deleting = null;
    }
  }

  function createdByName(expense: StateExpense): string {
    const member = tripState.members.find((row) => row.userId === expense.createdByUserId);
    return member ? shortName(member.name) : "someone";
  }
</script>

<div class="space-y-4">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="font-display text-3xl leading-tight">Expenses</h2>
      <p class="mt-0.5 text-sm text-ink-soft">
        {tripState.expenses.length}
        {tripState.expenses.length === 1 ? "entry" : "entries"} ·{" "}
        <span class="font-semibold text-ink">
          {formatMoney(visibleTotal, tripState.trip.currency)}
        </span>
        {category !== "all" || memberFilter !== "all" || query ? "shown" : "total"}
      </p>
    </div>
    <Button onclick={onAdd} class="hidden sm:inline-flex">
      <Plus class="size-4" /> Add expense
    </Button>
  </div>

  <div class="flex flex-col gap-2.5">
    <div class="relative">
      <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
      <input
        placeholder="Search expenses, notes or who paid…"
        class={`${inputClass} pl-9`}
        bind:value={query}
      />
    </div>
    <div class="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      <button
        type="button"
        onclick={() => (category = "all")}
        class={cn(
          "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-xs font-medium transition",
          category === "all"
            ? "border-ink bg-ink text-white"
            : "border-line bg-white text-ink-soft hover:border-ink/20",
        )}
      >
        All categories
      </button>
      {#each Object.keys(CATEGORY_META) as key (key)}
        {@const meta = CATEGORY_META[key as ExpenseCategory]}
        <button
          type="button"
          onclick={() => (category = key as ExpenseCategory)}
          class={cn(
            "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-medium transition",
            category === key
              ? "border-teal bg-teal-soft text-teal-dark"
              : "border-line bg-white text-ink-soft hover:border-ink/20",
          )}
        >
          <span>{meta.emoji}</span> {meta.label}
        </button>
      {/each}
    </div>
    <div class="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
      <Users class="ml-1 size-3.5 shrink-0 text-ink-soft" />
      <button
        type="button"
        onclick={() => (memberFilter = "all")}
        class={cn(
          "inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-[11px] font-medium transition",
          memberFilter === "all" ? "bg-ink text-white" : "bg-white text-ink-soft hover:bg-sand-dark",
        )}
      >
        Everyone
      </button>
      {#each tripState.members as member (member.id)}
        <button
          type="button"
          onclick={() => (memberFilter = member.id)}
          class={cn(
            "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition",
            memberFilter === member.id
              ? "bg-teal text-white"
              : "bg-white text-ink-soft hover:bg-sand-dark",
          )}
        >
          {shortName(member.name)}
        </button>
      {/each}
    </div>
  </div>

  {#if groups.length === 0}
    <EmptyState
      emoji="🧾"
      title={tripState.expenses.length === 0 ? "No expenses yet" : "Nothing matches"}
      body={tripState.expenses.length === 0
        ? "Add the first taxi, hotel or plate of kachoris. The split is worked out automatically."
        : "Try a different search or category filter."}
    >
      {#snippet action()}
        {#if tripState.expenses.length === 0}
          <Button onclick={onAdd}>
            <Plus class="size-4" /> Add the first expense
          </Button>
        {/if}
      {/snippet}
    </EmptyState>
  {:else}
    <div class="space-y-4">
      {#each groups as group (group.date)}
        <div>
          <div class="mb-2 flex items-center justify-between px-1">
            <div class="flex items-center gap-2">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                {relativeDayLabel(group.date, tripState.trip.startDate)}
              </h3>
              <span class="text-[11px] text-ink-soft/70">
                {new Date(`${group.date}T12:00:00+05:30`).toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
            <span class="text-xs font-semibold tabular-nums text-ink">
              {formatMoney(group.total, tripState.trip.currency)}
            </span>
          </div>
          <Card class="divide-y divide-line overflow-hidden">
            {#each group.rows as expense (expense.id)}
              {@const meta = CATEGORY_META[expense.category]}
              {@const myShare = expense.shares.find(
                (share) => share.memberId === tripState.me.memberId,
              )}
              {@const paidByMe = expense.paidByMemberId === tripState.me.memberId}
              {@const isOpen = expanded === expense.id}
              {@const editable =
                canEditExpense(tripState, expense.id) && tripState.trip.status === "active"}
              <div>
                <button
                  type="button"
                  onclick={() => (expanded = isOpen ? null : expense.id)}
                  class="flex w-full items-start gap-3 px-3.5 py-3 text-left transition hover:bg-sand/50 sm:px-4"
                >
                  <span class="grid size-9 shrink-0 place-items-center rounded-xl bg-sand-dark/70 text-base">
                    {meta.emoji}
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="flex items-center gap-1.5">
                      <span class="truncate text-sm font-semibold text-ink">{expense.title}</span>
                      {#if expense.splitType === "exact"}
                        <span class="rounded bg-sand-dark px-1.5 py-0.5 text-[9px] font-semibold text-ink-soft">
                          EXACT
                        </span>
                      {/if}
                    </span>
                    <span class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-soft">
                      <span>
                        {paidByMe
                          ? "You"
                          : shortName(memberName(tripState, expense.paidByMemberId))} paid
                      </span>
                      <span>·</span>
                      <span>{formatDateTime(expense.spentAt)}</span>
                      <span>·</span>
                      <span>{expense.shares.length} sharing</span>
                    </span>
                  </span>
                  <span class="shrink-0 text-right">
                    <span class="block text-sm font-semibold tabular-nums text-ink">
                      {formatMoney(expense.amountMinor, tripState.trip.currency)}
                    </span>
                    <span
                      class={cn(
                        "mt-0.5 block text-[10px] font-medium tabular-nums",
                        paidByMe ? "text-teal" : myShare ? "text-coral" : "text-ink-soft",
                      )}
                    >
                      {paidByMe
                        ? `you get back ${formatMoney(expense.amountMinor - (myShare?.shareMinor ?? 0), tripState.trip.currency)}`
                        : myShare
                          ? `your share ${formatMoney(myShare.shareMinor, tripState.trip.currency)}`
                          : "not involved"}
                    </span>
                  </span>
                  <ChevronDown
                    class={cn(
                      "mt-1 size-4 shrink-0 text-ink-soft transition",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>

                {#if isOpen}
                  <div class="border-t border-dashed border-line bg-sand/40 px-3.5 py-3 sm:px-4">
                    <div class="flex flex-wrap gap-1.5">
                      {#each expense.shares as share (share.memberId)}
                        {@const member = tripState.members.find((row) => row.id === share.memberId)}
                        <span
                          class="inline-flex items-center gap-1.5 rounded-full border border-line bg-white py-0.5 pl-0.5 pr-2 text-[11px]"
                        >
                          <Avatar
                            name={memberName(tripState, share.memberId)}
                            color={member?.avatarColor}
                            size="xs"
                            class="size-4 text-[7px]"
                          />
                          {shortName(memberName(tripState, share.memberId))}
                          <span class="font-semibold tabular-nums">
                            {formatMoney(share.shareMinor, tripState.trip.currency)}
                          </span>
                          {#if share.isOverride}
                            <Badge tone="gold">override</Badge>
                          {/if}
                        </span>
                      {/each}
                    </div>
                    {#if expense.notes}
                      <p class="mt-2.5 text-xs italic text-ink-soft">“{expense.notes}”</p>
                    {/if}
                    <div class="mt-3 flex items-center justify-between">
                      <span class="text-[10px] text-ink-soft">
                        Added by {createdByName(expense)}
                      </span>
                      {#if editable}
                        <div class="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onclick={() => onEdit(expense)}
                            class="h-8"
                          >
                            <Pencil class="size-3.5" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onclick={() => remove(expense)}
                            loading={deleting === expense.id}
                            class="h-8"
                          >
                            {#if deleting !== expense.id}
                              <Trash2 class="size-3.5" />
                            {/if}
                            Delete
                          </Button>
                        </div>
                      {/if}
                    </div>
                  </div>
                {/if}
              </div>
            {/each}
          </Card>
        </div>
      {/each}
    </div>
  {/if}

  {#if tripState.trip.status === "closed"}
    <p class="rounded-xl bg-sand-dark/50 px-4 py-3 text-center text-xs text-ink-soft">
      This trip is closed. Reopen it from settings to edit expenses.
    </p>
  {/if}
  <div class="flex justify-center sm:hidden">
    <Button onclick={onAdd} class="w-full max-w-xs">
      <Plus class="size-4" /> Add expense
    </Button>
  </div>
  {#if tripState.expenses.length > 0}
    <p class="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-ink-soft">
      <Receipt class="size-3" /> Totals are stored in paise, so they never drift.
    </p>
  {/if}
</div>
