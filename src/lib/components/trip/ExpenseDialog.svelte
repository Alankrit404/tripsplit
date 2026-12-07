<script lang="ts">
  import { AlertTriangle, CalendarClock, Check, Receipt, Users } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { formatMoney, parseAmountToMinor } from "$lib/money";
  import { fromDateTimeInput, toDateTimeInput } from "$lib/format";
  import {
    CATEGORY_META,
    type ExpenseCategory,
    type SplitType,
    type StateExpense,
    type TripState,
  } from "$lib/types";
  import { cn } from "$lib/utils";
  import { inputClass, selectClass, labelClass } from "$lib/ui";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import { isMemberEligible } from "$lib/components/trip/utils";

  let {
    open,
    onClose,
    tripState,
    expense = null,
    onSaved,
  }: {
    open: boolean;
    onClose: () => void;
    tripState: TripState;
    expense?: StateExpense | null;
    onSaved: () => Promise<unknown> | unknown;
  } = $props();

  const isAdmin = $derived(tripState.me.role === "admin");

  let title = $state("");
  let amount = $state("");
  let category = $state<ExpenseCategory>("food");
  let spentAt = $state("");
  let paidBy = $state("");
  let splitType = $state<SplitType>("equal");
  let participants = $state<string[]>([]);
  let exact = $state<Record<string, string>>({});
  let notes = $state("");
  let saving = $state(false);
  let lastOpen = false;

  function defaultSpentAt(): string {
    const now = new Date();
    const start = new Date(`${tripState.trip.startDate}T09:00:00+05:30`);
    const end = new Date(`${tripState.trip.endDate}T21:00:00+05:30`);
    if (now >= start && now <= end) return toDateTimeInput(now);
    return toDateTimeInput(start);
  }

  $effect(() => {
    if (open && !lastOpen) {
      lastOpen = true;
      if (expense) {
        title = expense.title;
        amount = (expense.amountMinor / 100).toString();
        category = expense.category;
        spentAt = toDateTimeInput(expense.spentAt);
        paidBy = expense.paidByMemberId;
        splitType = expense.splitType;
        participants = expense.shares.map((share) => share.memberId);
        exact = Object.fromEntries(
          expense.shares.map((share) => [share.memberId, (share.shareMinor / 100).toString()]),
        );
        notes = expense.notes ?? "";
      } else {
        const at = defaultSpentAt();
        const initialDate = new Date(fromDateTimeInput(at));
        title = "";
        amount = "";
        category = "food";
        spentAt = at;
        paidBy = tripState.me.memberId;
        splitType = "equal";
        participants = tripState.members
          .filter((member) => isMemberEligible(member, initialDate))
          .map((member) => member.id);
        exact = {};
        notes = "";
      }
      saving = false;
    }
    if (!open) lastOpen = false;
  });

  const spentDate = $derived(new Date(fromDateTimeInput(spentAt) || spentAt));
  const eligibleIds = $derived(
    new Set(
      tripState.members
        .filter((member) => !Number.isNaN(spentDate.getTime()) && isMemberEligible(member, spentDate))
        .map((member) => member.id),
    ),
  );

  const inTripRange = $derived.by(() => {
    if (Number.isNaN(spentDate.getTime())) return true;
    const start = new Date(`${tripState.trip.startDate}T00:00:00+05:30`).getTime();
    const end = new Date(`${tripState.trip.endDate}T23:59:59+05:30`).getTime();
    return spentDate.getTime() >= start && spentDate.getTime() <= end;
  });

  const amountMinor = $derived.by(() => {
    try {
      return parseAmountToMinor(amount);
    } catch {
      return 0;
    }
  });

  const exactTotal = $derived(
    participants.reduce((acc, id) => {
      try {
        return acc + parseAmountToMinor(exact[id] ?? "0");
      } catch {
        return acc;
      }
    }, 0),
  );

  const overrideIds = $derived(participants.filter((id) => !eligibleIds.has(id)));

  function changeSpentAt(next: string) {
    spentAt = next;
    const date = new Date(fromDateTimeInput(next) || next);
    if (Number.isNaN(date.getTime())) return;
    participants = tripState.members
      .filter((member) => isMemberEligible(member, date))
      .map((member) => member.id);
    exact = {};
  }

  function toggleParticipant(memberId: string) {
    participants = participants.includes(memberId)
      ? participants.filter((id) => id !== memberId)
      : [...participants, memberId];
  }

  async function submit(event: SubmitEvent) {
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
          `Exact shares add up to ${formatMoney(exactTotal, tripState.trip.currency)}, but the expense is ${formatMoney(minor, tripState.trip.currency)}`,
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

    saving = true;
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
        await api(`/api/trips/${tripState.trip.id}/expenses/${expense.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Expense updated");
      } else {
        await api(`/api/trips/${tripState.trip.id}/expenses`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Expense added");
      }
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the expense");
      saving = false;
    }
  }

  function reasonFor(member: (typeof tripState.members)[number]): string | null {
    if (eligibleIds.has(member.id)) return null;
    return member.leftAt && new Date(member.leftAt) < spentDate
      ? `Left ${new Date(member.leftAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
      : `Joined ${new Date(member.joinedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
  }
</script>

<Modal
  {open}
  {onClose}
  title={expense ? "Edit expense" : "Add an expense"}
  description={expense
    ? "Changes update everyone's balance instantly."
    : "Log what was spent. Everyone eligible for that date is included by default."}
  size="lg"
>
  <form id="expense-form" onsubmit={submit} class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
      <div>
        <label for="expense-title" class={labelClass}>What was it?</label>
        <input
          id="expense-title"
          required
          maxlength={80}
          placeholder="Dinner at Chokhi Dhani"
          class={inputClass}
          bind:value={title}
        />
      </div>
      <div>
        <label for="expense-amount" class={labelClass}>Amount ({tripState.trip.currency})</label>
        <div class="relative">
          <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-soft">
            {tripState.trip.currency === "INR" ? "₹" : tripState.trip.currency}
          </span>
          <input
            id="expense-amount"
            required
            inputmode="decimal"
            placeholder="2,400"
            class={`${inputClass} pl-10 text-lg font-semibold tabular-nums`}
            bind:value={amount}
          />
        </div>
      </div>
    </div>

    <div>
      <span class={labelClass}>Category</span>
      <div class="flex flex-wrap gap-1.5">
        {#each Object.keys(CATEGORY_META) as key (key)}
          {@const meta = CATEGORY_META[key as ExpenseCategory]}
          <button
            type="button"
            onclick={() => (category = key as ExpenseCategory)}
            class={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition",
              category === key
                ? "border-teal bg-teal-soft text-teal-dark"
                : "border-line bg-white text-ink-soft hover:border-ink/20",
            )}
          >
            <span>{meta.emoji}</span> {meta.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label for="spent-at" class={labelClass}>
          <span class="inline-flex items-center gap-1.5">
            <CalendarClock class="size-3.5" /> When
          </span>
        </label>
        <input
          id="spent-at"
          type="datetime-local"
          required
          class={inputClass}
          bind:value={spentAt}
          onchange={() => changeSpentAt(spentAt)}
        />
        {#if !inTripRange}
          <p class="mt-1 flex items-center gap-1 text-[11px] text-amber-700">
            <AlertTriangle class="size-3" /> Outside the trip dates
          </p>
        {/if}
      </div>
      <div>
        <label for="paid-by" class={labelClass}>Paid by</label>
        <select id="paid-by" class={selectClass} bind:value={paidBy}>
          {#each tripState.members as member (member.id)}
            <option value={member.id}>
              {member.name}{member.leftAt ? " (left)" : ""}
            </option>
          {/each}
        </select>
      </div>
    </div>

    <div>
      <div class="flex items-center justify-between">
        <span class={`${labelClass} mb-0`}>
          <span class="inline-flex items-center gap-1.5">
            <Users class="size-3.5" /> Split between
          </span>
        </span>
        <div class="mb-1.5 flex rounded-lg bg-sand-dark p-0.5 text-[11px] font-semibold">
          {#each ["equal", "exact"] as type (type)}
            <button
              type="button"
              onclick={() => (splitType = type as SplitType)}
              class={cn(
                "rounded-md px-2.5 py-1 capitalize transition",
                splitType === type ? "bg-white text-ink shadow-sm" : "text-ink-soft",
              )}
            >
              {type}
            </button>
          {/each}
        </div>
      </div>

      <div class="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {#each tripState.members as member (member.id)}
          {@const eligible = eligibleIds.has(member.id)}
          {@const checked = participants.includes(member.id)}
          {@const reason = reasonFor(member)}
          <label
            class={cn(
              "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition",
              checked ? "bg-teal-soft/35" : "hover:bg-sand/60",
              !eligible && !isAdmin && "cursor-not-allowed opacity-55",
            )}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={!eligible && !isAdmin}
              onchange={() => toggleParticipant(member.id)}
              class="size-4 accent-teal"
            />
            <Avatar name={member.name} color={member.avatarColor} size="xs" />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-ink">{member.name}</span>
              {#if reason}
                <span class="flex items-center gap-1 text-[10px] text-amber-700">
                  <AlertTriangle class="size-2.5" /> {reason} · not eligible
                </span>
              {:else}
                <span class="text-[10px] text-ink-soft">On the trip</span>
              {/if}
            </span>
            {#if !eligible && isAdmin && checked}
              <Badge tone="gold">Admin override</Badge>
            {/if}
            {#if splitType === "exact" && checked}
              <span class="w-24">
                <input
                  aria-label={`Exact share for ${member.name}`}
                  inputmode="decimal"
                  placeholder="0"
                  value={exact[member.id] ?? ""}
                  oninput={(event) => {
                    exact = { ...exact, [member.id]: event.currentTarget.value };
                  }}
                  onclick={(event) => event.preventDefault()}
                  class={`${inputClass} h-9 text-right text-sm tabular-nums`}
                />
              </span>
            {/if}
          </label>
        {/each}
      </div>

      {#if splitType === "exact"}
        <div class="mt-2 flex items-center justify-between text-xs">
          <span class="text-ink-soft">Exact total</span>
          <span
            class={cn(
              "font-semibold tabular-nums",
              exactTotal === amountMinor && amountMinor > 0 ? "text-teal" : "text-coral",
            )}
          >
            {formatMoney(exactTotal, tripState.trip.currency)} /{" "}
            {formatMoney(amountMinor, tripState.trip.currency)}
          </span>
        </div>
      {:else}
        <p class="mt-2 text-[11px] text-ink-soft">
          Equal splits round to the paisa — the first people in the list absorb the extra paisa,
          so the total always matches exactly.
        </p>
      {/if}

      {#if overrideIds.length > 0}
        <p
          class="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800"
        >
          <AlertTriangle class="mt-0.5 size-3 shrink-0" />
          {isAdmin
            ? `${overrideIds.length} ${overrideIds.length === 1 ? "person is" : "people are"} outside their join/leave window. They will be charged because you are the admin.`
            : "Some selected people aren't eligible for this date."}
        </p>
      {/if}
    </div>

    <div>
      <label for="expense-notes" class={labelClass}>
        <span class="inline-flex items-center gap-1.5">
          <Receipt class="size-3.5" /> Note (optional)
        </span>
      </label>
      <textarea
        id="expense-notes"
        maxlength={300}
        placeholder="Booked in advance, non-refundable…"
        class="min-h-16 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
        bind:value={notes}
      ></textarea>
    </div>
  </form>

  {#snippet footer()}
    <div class="flex items-center justify-between gap-3">
      <p class="hidden text-xs text-ink-soft sm:block">
        {participants.length}
        {participants.length === 1 ? "person" : "people"} sharing
        {#if amountMinor > 0}
          {" · "}{formatMoney(
            Math.floor(amountMinor / Math.max(1, participants.length)),
            tripState.trip.currency,
          )} each
        {/if}
      </p>
      <div class="flex flex-1 justify-end gap-2 sm:flex-none">
        <Button type="button" variant="secondary" onclick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" form="expense-form" loading={saving}>
          <Check class="size-4" /> {expense ? "Save changes" : "Add expense"}
        </Button>
      </div>
    </div>
  {/snippet}
</Modal>
