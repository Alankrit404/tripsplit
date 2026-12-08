<script lang="ts">
  import { ChevronRight, LogOut, LifeBuoy, Moon, Settings, Sun } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { chooseTheme, themeState, themes, toggleMode } from "$lib/theme.svelte";
  import { cn } from "$lib/utils";
  import Avatar from "$lib/components/Avatar.svelte";
  import ProfileDialog from "$lib/components/ProfileDialog.svelte";

  let {
    name,
    avatarColor,
    upiId = null,
  }: { name: string; avatarColor: string; upiId?: string | null } = $props();
  let open = $state(false);
  let profileOpen = $state(false);
  let loading = $state(false);

  function openProfile() {
    open = false;
    profileOpen = true;
  }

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
    aria-expanded={open}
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
      <button
        type="button"
        onclick={openProfile}
        class="flex w-full items-center gap-2 border-b border-line px-3 py-2.5 text-left transition hover:bg-sand"
      >
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold">{name}</p>
          <p class="mt-0.5 flex items-center gap-1.5 text-xs text-ink-soft">
            <span>Your profile</span>
            {#if upiId}
              <span
                class="rounded-full bg-primary-container px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-on-primary-container"
              >
                UPI
              </span>
            {/if}
          </p>
        </div>
        <ChevronRight class="size-3.5 shrink-0 text-ink-soft" />
      </button>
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

      <div class="mt-1 border-t border-line px-3 pb-1 pt-2.5">
        <div class="flex items-center justify-between">
          <p class="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">Theme</p>
          <button
            type="button"
            onclick={toggleMode}
            class="grid size-7 place-items-center rounded-full bg-sand text-ink-soft transition hover:bg-sand-dark hover:text-ink"
            aria-label={themeState.mode === "light" ? "Switch to dark mode" : "Switch to light mode"}
            title={themeState.mode === "light" ? "Dark mode" : "Light mode"}
          >
            {#if themeState.mode === "light"}<Moon class="size-3.5" />{:else}<Sun class="size-3.5" />{/if}
          </button>
        </div>
        <div class="mt-2 flex items-center gap-2.5">
          {#each themes as item (item.id)}
            <button
              type="button"
              onclick={() => chooseTheme(item.id)}
              class={cn(
                "size-6 rounded-full ring-1 ring-on-surface/15 transition",
                themeState.theme === item.id
                  ? "ring-2 ring-teal ring-offset-2 ring-offset-white"
                  : "hover:scale-110",
              )}
              style={`background-color: ${item.seed}`}
              aria-label={item.label}
              aria-pressed={themeState.theme === item.id}
              title={item.label}
            ></button>
          {/each}
        </div>
      </div>

      <button
        type="button"
        onclick={signOut}
        disabled={loading}
        class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm m3-balance-owe hover:bg-secondary-container disabled:opacity-60"
      >
        <LogOut class="size-4" /> {loading ? "Signing out…" : "Sign out"}
      </button>
    </div>
  {/if}

  <ProfileDialog
    open={profileOpen}
    onClose={() => (profileOpen = false)}
    {name}
    {avatarColor}
    initialUpiId={upiId}
  />
</div>
