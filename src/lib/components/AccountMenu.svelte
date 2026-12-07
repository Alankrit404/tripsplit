<script lang="ts">
  import { LogOut, LifeBuoy, Settings } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import Avatar from "$lib/components/Avatar.svelte";

  let { name, avatarColor }: { name: string; avatarColor: string } = $props();
  let open = $state(false);
  let loading = $state(false);

  async function signOut() {
    loading = true;
    try {
      await api("/api/auth/logout", { method: "POST" });
      toast.success("Signed out");
      await goto("/", { invalidateAll: true });
    } catch {
      toast.error("Could not sign out");
      loading = false;
    }
  }
</script>

<div class="relative">
  <button
    type="button"
    onclick={() => (open = !open)}
    class="flex items-center gap-2 rounded-full p-0.5 transition hover:opacity-80"
    aria-label="Account menu"
  >
    <Avatar {name} color={avatarColor} size="sm" />
  </button>
  {#if open}
    <button
      type="button"
      class="fixed inset-0 z-40 cursor-default"
      onclick={() => (open = false)}
      aria-label="Close menu"
    ></button>
    <div
      class="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-xl"
    >
      <div class="border-b border-line px-3 py-2.5">
        <p class="truncate text-sm font-semibold">{name}</p>
        <p class="truncate text-xs text-ink-soft">Your account</p>
      </div>
      <button
        type="button"
        onclick={() => {
          open = false;
          goto("/dashboard");
        }}
        class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-sand"
      >
        <Settings class="size-4 text-ink-soft" /> All trips
      </button>
      <button
        type="button"
        onclick={() => {
          open = false;
          goto("/join");
        }}
        class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-sand"
      >
        <LifeBuoy class="size-4 text-ink-soft" /> Join a trip
      </button>
      <button
        type="button"
        onclick={signOut}
        disabled={loading}
        class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-coral-soft disabled:opacity-60"
      >
        <LogOut class="size-4" /> {loading ? "Signing out…" : "Sign out"}
      </button>
    </div>
  {/if}
</div>
