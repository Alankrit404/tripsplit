<script lang="ts">
  import {
    CalendarDays,
    Copy,
    DoorOpen,
    Lock,
    Save,
    Unlock,
    Users,
  } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api, copyText } from "$lib/client";
  import { formatDate } from "$lib/format";
  import type { TripState } from "$lib/types";
  import { inputClass, labelClass } from "$lib/ui";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";

  let {
    open,
    onClose,
    tripState,
    refresh,
    onOpenMembers,
  }: {
    open: boolean;
    onClose: () => void;
    tripState: TripState;
    refresh: () => Promise<unknown>;
    onOpenMembers: () => void;
  } = $props();

  const isAdmin = $derived(tripState.me.role === "admin");
  let name = $state("");
  let startDate = $state("");
  let endDate = $state("");
  let saving = $state(false);
  let statusBusy = $state(false);
  let lastOpen = false;

  $effect(() => {
    if (open && !lastOpen) {
      lastOpen = true;
      name = tripState.trip.name;
      startDate = tripState.trip.startDate;
      endDate = tripState.trip.endDate;
      saving = false;
      statusBusy = false;
    }
    if (!open) lastOpen = false;
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (endDate < startDate) {
      toast.error("The end date must be on or after the start date");
      return;
    }
    saving = true;
    try {
      await api(`/api/trips/${tripState.trip.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name, startDate, endDate }),
      });
      toast.success("Trip updated");
      await refresh();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the trip");
      saving = false;
    }
  }

  async function toggleClosed() {
    const closing = tripState.trip.status === "active";
    if (
      closing &&
      !window.confirm(
        "Close the trip? New expenses and payments will be blocked until it is reopened. This is what the final report is for.",
      )
    ) {
      return;
    }
    statusBusy = true;
    try {
      await api(`/api/trips/${tripState.trip.id}/close`, {
        method: "POST",
        body: JSON.stringify({ closed: closing }),
      });
      toast.success(closing ? "Trip closed — final report ready" : "Trip reopened");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change the trip status");
    } finally {
      statusBusy = false;
    }
  }

  async function copyInvite() {
    try {
      await copyText(`${window.location.origin}/join?code=${tripState.trip.joinCode}`);
      toast.success("Invite link copied");
    } catch {
      toast.error("Could not copy");
    }
  }
</script>

<Modal
  {open}
  {onClose}
  title="Trip settings"
  description={isAdmin ? "You are the admin for this trip." : "Only the admin can edit these."}
  size="md"
>
  <div class="space-y-5">
    <div class="flex items-center justify-between rounded-xl bg-sand/80 px-3.5 py-3">
      <div>
        <p class="flex items-center gap-1.5 text-[11px] font-semibold">
          <Users class="size-3.5 text-teal" /> Join code
        </p>
        <p class="font-mono text-base font-bold tracking-[0.18em]">{tripState.trip.joinCode}</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge tone={tripState.trip.status === "closed" ? "coral" : "green"}>
          {tripState.trip.status === "closed" ? "Closed" : "Active"}
        </Badge>
        <Button size="sm" variant="secondary" onclick={copyInvite} class="h-8">
          <Copy class="size-3" /> Copy link
        </Button>
      </div>
    </div>

    <form onsubmit={save} class="space-y-4">
      <div>
        <label for="settings-name" class={labelClass}>Trip name</label>
        <input
          id="settings-name"
          class={inputClass}
          bind:value={name}
          disabled={!isAdmin}
          required
          maxlength={80}
        />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="settings-start" class={labelClass}>
            <span class="inline-flex items-center gap-1">
              <CalendarDays class="size-3" /> Start
            </span>
          </label>
          <input
            id="settings-start"
            type="date"
            class={inputClass}
            bind:value={startDate}
            disabled={!isAdmin}
            onchange={() => {
              if (startDate > endDate) endDate = startDate;
            }}
            required
          />
        </div>
        <div>
          <label for="settings-end" class={labelClass}>End</label>
          <input
            id="settings-end"
            type="date"
            class={inputClass}
            min={startDate}
            bind:value={endDate}
            disabled={!isAdmin}
            required
          />
        </div>
      </div>
      <div>
        <p class="text-[11px] text-ink-soft">
          The trip currently runs {formatDate(tripState.trip.startDate)} to{" "}
          {formatDate(tripState.trip.endDate)}. Changing dates does not move existing expenses.
        </p>
      </div>
      {#if isAdmin}
        <div class="flex justify-end">
          <Button type="submit" loading={saving}>
            <Save class="size-4" /> Save changes
          </Button>
        </div>
      {/if}
    </form>

    <div class="border-t border-line pt-4">
      <h4 class="text-sm font-semibold">Group & access</h4>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onclick={onOpenMembers}>
          <Users class="size-3.5" /> Manage members
        </Button>
        {#if isAdmin}
          <Button
            variant={tripState.trip.status === "closed" ? "primary" : "secondary"}
            size="sm"
            onclick={toggleClosed}
            loading={statusBusy}
          >
            {#if tripState.trip.status === "closed"}
              <Unlock class="size-3.5" /> Reopen trip
            {:else}
              <Lock class="size-3.5" /> Close trip & finalise
            {/if}
          </Button>
        {/if}
      </div>
      <p class="mt-2 text-[11px] leading-relaxed text-ink-soft">
        {tripState.trip.status === "closed"
          ? "Closed trips are read-only. Reopen to fix a missed expense or record a payment."
          : "Closing locks the ledger and marks the report as final. It does not delete anything."}
      </p>
    </div>

    {#if tripState.me.isActive}
      <div class="rounded-xl border border-line p-3.5">
        <p class="flex items-center gap-1.5 text-xs font-semibold">
          <DoorOpen class="size-3.5 text-coral" /> Leaving the trip
        </p>
        <p class="mt-1 text-[11px] leading-relaxed text-ink-soft">
          You can leave from the members list. Your history stays in the ledger, but future
          expenses won't include you. Only an admin can add you back.
        </p>
      </div>
    {:else}
      <p class="rounded-xl bg-coral-soft px-3.5 py-3 text-[11px] text-[#b3423a]">
        You have left this trip. Ask an admin to re-add you if you need to make changes.
      </p>
    {/if}
  </div>
</Modal>
