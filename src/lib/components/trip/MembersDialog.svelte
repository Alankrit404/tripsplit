<script lang="ts">
  import {
    CalendarDays,
    Copy,
    Crown,
    LogOut,
    ShieldCheck,
    UserCheck,
    UserMinus,
    Users,
  } from "@lucide/svelte";
  import { toast } from "svelte-sonner";
  import { api, copyText } from "$lib/client";
  import { formatDate } from "$lib/format";
  import type { TripState } from "$lib/types";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";

  let {
    open,
    onClose,
    tripState,
    refresh,
    onLeave,
  }: {
    open: boolean;
    onClose: () => void;
    tripState: TripState;
    refresh: () => Promise<unknown>;
    onLeave: () => void;
  } = $props();

  let busy = $state<string | null>(null);
  const isAdmin = $derived(tripState.me.role === "admin");
  const admins = $derived(tripState.members.filter((member) => member.role === "admin"));

  async function act(memberId: string, action: string, label: string) {
    busy = memberId + action;
    try {
      await api(`/api/trips/${tripState.trip.id}/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      toast.success(label);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the member");
    } finally {
      busy = null;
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
  title="The group"
  description="Everyone who has been part of this trip, and when."
>
  <div class="divide-y divide-line">
    {#each tripState.members as member (member.id)}
      {@const isMe = member.id === tripState.me.memberId}
      {@const isOnlyAdmin = member.role === "admin" && admins.length <= 1}
      <div class="flex flex-wrap items-center gap-3 py-3">
        <Avatar name={member.name} color={member.avatarColor} size="md" />
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <p class="truncate text-sm font-semibold">{member.name}</p>
            {#if isMe}<Badge tone="teal">You</Badge>{/if}
            {#if member.role === "admin"}
              <Badge tone="gold"><Crown class="size-2.5" /> Admin</Badge>
            {/if}
            {#if member.removedAt}
            <Badge tone="coral">Removed</Badge>
          {:else if member.leftAt}<Badge tone="coral">Left</Badge>
          {/if}
          </div>
          <p class="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] text-ink-soft">
            <span class="inline-flex items-center gap-1">
              <CalendarDays class="size-2.5" /> joined {formatDate(member.joinedAt)}
            </span>
            {#if member.removedAt}
              <span>· removed {formatDate(member.removedAt)} · only an admin can add them back</span>
            {:else if member.leftAt}
              <span>· left {formatDate(member.leftAt)} · can rejoin with the code</span>
            {:else}
              <span>· still on the trip</span>
            {/if}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-1">
          {#if isMe && !member.leftAt}
            <Button
              size="sm"
              variant="ghost"
              class="h-8 text-[11px]"
              onclick={onLeave}
            >
              <LogOut class="size-3" /> Leave
            </Button>
          {/if}

          {#if isAdmin && !isMe}
            {#if member.leftAt}
              <Button
                size="sm"
                variant="secondary"
                class="h-8 text-[11px]"
                loading={busy === `${member.id}mark-active`}
                onclick={() => act(member.id, "mark-active", `${member.name} is back on the trip`)}
              >
                <UserCheck class="size-3" /> Re-add
              </Button>
            {:else}
              <Button
                size="sm"
                variant="secondary"
                class="h-8 text-[11px]"
                loading={busy === `${member.id}mark-left`}
                onclick={() => {
                  if (
                    window.confirm(
                      `Remove ${member.name} from the trip? They can only be added back by an admin.`,
                    )
                  ) {
                    act(member.id, "mark-left", `${member.name} removed from the trip`);
                  }
                }}
              >
                <UserMinus class="size-3" /> Mark left
              </Button>
            {/if}
            {#if member.role === "admin"}
              <Button
                size="sm"
                variant="ghost"
                class="h-8 text-[11px]"
                loading={busy === `${member.id}demote`}
                onclick={() => act(member.id, "demote", `${member.name} is now a member`)}
              >
                <ShieldCheck class="size-3" /> Demote
              </Button>
            {:else}
              <Button
                size="sm"
                variant="ghost"
                class="h-8 text-[11px]"
                loading={busy === `${member.id}promote`}
                onclick={() => act(member.id, "promote", `${member.name} is now an admin`)}
              >
                <Crown class="size-3" /> Make admin
              </Button>
            {/if}
          {/if}

          {#if isMe && isAdmin && isOnlyAdmin}
            <span class="text-[9px] text-ink-soft">Make someone else admin first</span>
          {/if}
        </div>
      </div>
    {/each}
  </div>

  <div class="mt-4 rounded-xl bg-sand/80 px-3.5 py-3">
    <p class="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
      <Users class="size-3.5 text-teal" /> How late joiners are handled
    </p>
    <p class="mt-1 text-[11px] leading-relaxed text-ink-soft">
      Each member has a join time and an optional leave time. Expenses are only split with
      people whose window covers the expense date. An admin can override a specific expense
      when the group agrees.
    </p>
    <p class="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
      Members who <span class="font-semibold">leave</span> can rejoin anytime with the trip
      code. Members an admin <span class="font-semibold">removes</span> can only be added back
      by an admin.
    </p>
  </div>

  {#snippet footer()}
    <div class="flex items-center justify-between gap-3">
      <Button variant="secondary" size="sm" onclick={copyInvite}>
        <Copy class="size-3.5" /> Invite link
      </Button>
      <p class="text-[11px] text-ink-soft">
        Code <span class="font-mono font-bold tracking-wider">{tripState.trip.joinCode}</span>
      </p>
    </div>
  {/snippet}
</Modal>
