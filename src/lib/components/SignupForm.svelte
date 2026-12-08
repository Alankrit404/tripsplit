<script lang="ts">
  import { ArrowRight, Eye, EyeOff } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { inputClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";

  let { onSwitch }: { onSwitch?: () => void } = $props();

  let name = $state("");
  let username = $state("");
  let password = $state("");
  let showPassword = $state(false);
  let loading = $state(false);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    loading = true;
    try {
      await api("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, username, password }),
      });
      toast.success("Account created");
      await goto("/dashboard", { invalidateAll: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create your account");
      loading = false;
    }
  }
</script>

<form onsubmit={submit} class="space-y-4">
  <div>
    <label for="name" class={labelClass}>Name</label>
    <input
      id="name"
      autocomplete="name"
      required
      maxlength={60}
      placeholder="Aman Sharma"
      class={inputClass}
      bind:value={name}
    />
    <p class="mt-1.5 text-xs text-ink-soft">Your friends will see this name.</p>
  </div>
  <div>
    <label for="username" class={labelClass}>Username</label>
    <input
      id="username"
      autocomplete="username"
      required
      maxlength={30}
      pattern="[a-zA-Z0-9._-]+"
      placeholder="aman.sharma"
      class={inputClass}
      bind:value={username}
    />
    <p class="mt-1.5 text-xs text-ink-soft">
      Your unique username for signing in — no email needed.
    </p>
  </div>
  <div>
    <label for="password" class={labelClass}>Password</label>
    <div class="relative">
      <input
        id="password"
        type={showPassword ? "text" : "password"}
        autocomplete="new-password"
        required
        minlength={8}
        placeholder="At least 8 characters"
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
    <p class="mt-1.5 text-xs text-ink-soft">Use 8 or more characters.</p>
  </div>
  <Button type="submit" size="lg" class="w-full" loading={loading}>
    Create account <ArrowRight class="size-4" />
  </Button>
  <p class="text-center text-sm text-ink-soft">
    Already have an account?{" "}
    {#if onSwitch}
      <button type="button" onclick={onSwitch} class="font-semibold text-teal hover:underline">
        Sign in
      </button>
    {:else}
      <a href="/" class="font-semibold text-teal hover:underline">Sign in</a>
    {/if}
  </p>
</form>
