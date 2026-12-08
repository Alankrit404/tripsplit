<script lang="ts">
  import { ArrowRight, HandCoins, Info } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import type { StateTransfer, TripState } from "$lib/types";
  import { inputClass, selectClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";

  let {
    open,
    onClose,
    tripState,
    preset = null,
    onSaved,
  }: {
    open: boolean;
    onClose: () => void;
    tripState: TripState;
    preset?: StateTransfer | null;
    onSaved: () => Promise<unknown> | unknown;
  } = $props();

  let fromMemberId = $state("");
  let toMemberId = $state("");
  let amount = $state("");
  let saving = $state(false);
  let lastOpen = false;

  const fromName = $derived(
    tripState.members.find((member) => member.id === fromMemberId)?.name ?? "Someone",
  );
  const toName = $derived(
    tripState.members.find((member) => member.id === toMemberId)?.name ?? "someone",
  );

  $effect(() => {
    if (open && !lastOpen) {
      lastOpen = true;
      if (preset) {
        fromMemberId = preset.fromMemberId;
        toMemberId = preset.toMemberId;
        amount = (preset.amountMinor / 100).toString();
      } else {
        fromMemberId = tripState.me.memberId;
        toMemberId = tripState.members.find((member) => member.id !== tripState.me.memberId)?.id ?? "";
        amount = "";
      }
      saving = false;
    }
    if (!open) lastOpen = false;
  });

  // Keep the "to" side valid when the sender changes.
  $effect(() => {
    if (fromMemberId && toMemberId === fromMemberId) {
      toMemberId = tripState.members.find((member) => member.id !== fromMemberId)?.id ?? "";
    }
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    saving = true;
    try {
      await api(`/api/trips/${tripState.trip.id}/payments`, {
        method: "POST",
        body: JSON.stringify({ fromMemberId, toMemberId, amount }),
      });
      toast.success(`Payment marked as paid — ${fromName} → ${toName}`);
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not mark the payment as paid");
      saving = false;
    }
  }
</script>

<Modal
  {open}
  {onClose}
  title="Mark payment"
  description="Money actually moved between two people. This adjusts both balances."
  size="sm"
>
  <form id="payment-form" onsubmit={submit} class="space-y-4">
    <div class="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
      <div>
        <label for="from-member" class={labelClass}>From</label>
        <select id="from-member" class={selectClass} bind:value={fromMemberId}>
          {#each tripState.members as member (member.id)}
            <option value={member.id}>{member.name}</option>
          {/each}
        </select>
      </div>
      <ArrowRight class="mb-3 size-4 text-ink-soft" />
      <div>
        <label for="to-member" class={labelClass}>To</label>
        <select id="to-member" class={selectClass} bind:value={toMemberId}>
          {#each tripState.members.filter((member) => member.id !== fromMemberId) as member (member.id)}
            <option value={member.id}>{member.name}</option>
          {/each}
        </select>
      </div>
    </div>
    <div>
      <label for="payment-amount" class={labelClass}>Amount ({tripState.trip.currency})</label>
      <input
        id="payment-amount"
        required
        inputmode="decimal"
        placeholder="1,200"
        class={`${inputClass} text-lg font-semibold tabular-nums`}
        bind:value={amount}
      />
    </div>
    <p class="flex items-start gap-1.5 rounded-lg bg-teal-soft/60 px-3 py-2 text-[11px] leading-relaxed text-teal-dark">
      <Info class="mt-0.5 size-3 shrink-0" />
      Marking {fromName} as having paid {toName} moves both balances towards zero. It is
      not an expense and does not change the trip total.
    </p>
  </form>

  {#snippet footer()}
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={onClose} disabled={saving}>Cancel</Button>
      <Button type="submit" form="payment-form" loading={saving}>
        <HandCoins class="size-4" /> Mark paid
      </Button>
    </div>
  {/snippet}
</Modal>
