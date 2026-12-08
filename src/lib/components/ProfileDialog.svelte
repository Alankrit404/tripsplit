<script lang="ts">
  import { Loader2, Smartphone } from "@lucide/svelte";
  import { invalidateAll } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { isValidUpiId } from "$lib/upi";
  import { inputClass, labelClass } from "$lib/ui";
  import Avatar from "$lib/components/Avatar.svelte";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";

  type Profile = {
    name: string;
    username: string | null;
    email: string | null;
    upiId: string | null;
    isGuest: boolean;
  };

  let {
    open,
    onClose,
    name,
    avatarColor,
    initialUpiId = null,
  }: {
    open: boolean;
    onClose: () => void;
    name: string;
    avatarColor: string;
    initialUpiId?: string | null;
  } = $props();

  let profile = $state<Profile | null>(null);
  let upiId = $state("");
  let loading = $state(false);
  let saving = $state(false);
  let error = $state("");
  let wasOpen = false;

  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true;
      upiId = initialUpiId ?? "";
      error = "";
      void load();
    }
    if (!open) wasOpen = false;
  });

  async function load() {
    loading = true;
    try {
      const data = await api<Profile>("/api/profile");
      profile = data;
      upiId = data.upiId ?? "";
    } catch (issue) {
      toast.error(issue instanceof Error ? issue.message : "Could not load your profile");
    } finally {
      loading = false;
    }
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = upiId.trim();
    if (trimmed && !isValidUpiId(trimmed)) {
      error = "Enter a valid UPI ID like name@okhdfcbank";
      return;
    }

    saving = true;
    error = "";
    try {
      const result = await api<{ upiId: string | null }>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ upiId: trimmed || null }),
      });
      toast.success(result.upiId ? "UPI ID saved" : "UPI ID removed");
      onClose();
      await invalidateAll();
    } catch (issue) {
      toast.error(issue instanceof Error ? issue.message : "Could not save your UPI ID");
    } finally {
      saving = false;
    }
  }
</script>

<Modal
  {open}
  {onClose}
  title="Your profile"
  description="Set the UPI ID your trip mates can pay you on."
  size="sm"
>
  <form id="profile-form" onsubmit={save} class="space-y-4">
    <div class="flex items-center gap-3 rounded-xl border border-line bg-sand/60 p-3">
      <Avatar name={profile?.name ?? name} color={avatarColor} size="md" />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold">{profile?.name ?? name}</p>
        <p class="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
          {#if profile?.isGuest}
            <Badge tone="gold">Guest</Badge>
          {:else if profile?.username}
            @{profile.username}
          {:else}
            Your account
          {/if}
        </p>
      </div>
    </div>

    <div>
      <div class="flex items-center justify-between gap-2">
        <label for="profile-upi" class={labelClass}>UPI ID</label>
        {#if upiId}
          <button
            type="button"
            class="-mt-1 text-[11px] font-medium text-coral transition hover:underline"
            onclick={() => {
              upiId = "";
              error = "";
            }}
          >
            Remove
          </button>
        {/if}
      </div>
      <input
        id="profile-upi"
        class={inputClass}
        class:border-coral={!!error}
        placeholder="name@okhdfcbank"
        bind:value={upiId}
        oninput={() => (error = "")}
        disabled={loading || saving}
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        inputmode="email"
      />
      {#if error}
        <p class="mt-1.5 text-[11px] text-coral">{error}</p>
      {:else if loading}
        <p class="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
          <Loader2 class="size-3 animate-spin" /> Loading your saved UPI ID…
        </p>
      {:else}
        <p class="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
          <Smartphone class="mt-0.5 size-3 shrink-0 text-teal" />
          Only people on your trips see this. TripSplit never handles the money.
        </p>
      {/if}
    </div>
  </form>

  {#snippet footer()}
    <div class="flex justify-end gap-2">
      <Button variant="secondary" onclick={onClose} disabled={saving}>Cancel</Button>
      <Button type="submit" form="profile-form" loading={saving} disabled={loading}>
        Save
      </Button>
    </div>
  {/snippet}
</Modal>
