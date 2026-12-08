<script lang="ts">
  import { DoorOpen, Ticket } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import type { TripState } from "$lib/types";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";

  let {
    open,
    onClose,
    tripState,
    refresh,
  }: {
    open: boolean;
    onClose: () => void;
    tripState: TripState;
    refresh: () => Promise<unknown>;
  } = $props();

  let leaving = $state(false);

  async function leave() {
    leaving = true;
    try {
      await api(`/api/trips/${tripState.trip.id}/members/${tripState.me.memberId}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "leave" }),
      });
      toast.success("You left the trip");
      await refresh();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not leave the trip");
    } finally {
      leaving = false;
    }
  }
</script>

<Modal
  {open}
  {onClose}
  title="Leave this trip?"
  description="Your history stays in the ledger, but future expenses won't include you."
  size="sm"
>
  <div class="space-y-3">
    <p class="flex items-start gap-2 text-[11px] leading-relaxed text-ink-soft">
      <Ticket class="mt-0.5 size-3.5 shrink-0 text-teal" />
      You can rejoin anytime with the trip code — your share only starts again from the day you
      come back.
    </p>
    <p class="flex items-start gap-2 text-[11px] leading-relaxed text-ink-soft">
      <DoorOpen class="mt-0.5 size-3.5 shrink-0 text-teal" />
      An admin can also add you back from the members list. Leaving does not delete anything.
    </p>
  </div>

  {#snippet footer()}
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={onClose} disabled={leaving}>Cancel</Button>
      <Button variant="danger" onclick={leave} loading={leaving}>
        <DoorOpen class="size-4" /> Leave trip
      </Button>
    </div>
  {/snippet}
</Modal>