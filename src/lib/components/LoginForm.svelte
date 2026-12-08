<script lang="ts">
  import { ArrowRight, Eye, EyeOff } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { inputClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";

  let { next = "/dashboard", onSwitch }: { next?: string; onSwitch?: () => void } = $props();
  let username = $state("");
  let password = $state("");
  let showPassword = $state(false);
  let loading = $state(false);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    loading = true;
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      toast.success("Welcome back");
      await goto(next, { invalidateAll: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign in");
      loading = false;
    }
  }
</script>

<form onsubmit={submit} class="space-y-4">
  <div>
    <label for="username" class={labelClass}>Username</label>
    <!-- svelte-ignore a11y_autofocus -->
    <input
      id="username"
      type="text"
      autocomplete="username"
      autofocus
      required
      placeholder="Your username"
      class={inputClass}
      bind:value={username}
    />
  </div>
  <div>
    <label for="password" class={labelClass}>Password</label>
    <div class="relative">
      <input
        id="password"
        type={showPassword ? "text" : "password"}
        autocomplete="current-password"
        required
        placeholder="Your password"
        class={`${inputClass} pr-11`}
        bind:value={password}
      />
      <button
        type="button"
        onclick={() => (showPassword = !showPassword)}
        class="absolute right-1 top-1 grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-sand-dark"
        aria-label={showPassword ? "Hide password" : "Show password"}
      >
        {#if showPassword}<EyeOff class="size-4" />{:else}<Eye class="size-4" />{/if}
      </button>
    </div>
  </div>
  <Button type="submit" size="lg" class="w-full" loading={loading}>
    Sign in <ArrowRight class="size-4" />
  </Button>
  <p class="text-center text-sm text-ink-soft">
    New to TripSplit?{" "}
    {#if onSwitch}
      <button type="button" onclick={onSwitch} class="font-semibold text-teal hover:underline">
        Create an account
      </button>
    {:else}
      <a href="/signup" class="font-semibold text-teal hover:underline">Create an account</a>
    {/if}
  </p>
</form>
