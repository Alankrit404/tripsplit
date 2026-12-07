<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { inputClass, labelClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";

  let {
    initialCode = "",
    signedInName = "",
  }: { initialCode?: string; signedInName?: string } = $props();

  // svelte-ignore state_referenced_locally
  let code = $state(initialCode.toUpperCase());
  // svelte-ignore state_referenced_locally
  let name = $state(signedInName);
  let loading = $state(false);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    loading = true;
    try {
      const result = await api<{ tripId: string }>("/api/trips/join", {
        method: "POST",
        body: JSON.stringify({ code, name: signedInName ? undefined : name }),
      });
      toast.success("You're in");
      await goto(`/trips/${result.tripId}`, { invalidateAll: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join the trip");
      loading = false;
    }
  }
</script>

<form onsubmit={submit} class="space-y-4">
  <div>
    <label for="code" class={labelClass}>Trip code</label>
    <input
      id="code"
      required
      placeholder="ABC123"
      maxlength={10}
      class={`${inputClass} text-center text-lg font-semibold tracking-[0.3em]`}
      bind:value={code}
      oninput={() => (code = code.toUpperCase())}
    />
  </div>
  {#if !signedInName}
    <div>
      <label for="join-name" class={labelClass}>Your name</label>
      <input
        id="join-name"
        required
        placeholder="How the group knows you"
        class={inputClass}
        bind:value={name}
      />
      <p class="mt-1.5 text-xs text-ink-soft">
        You don't need an account — we'll create a guest profile.
      </p>
    </div>
  {:else}
    <p class="rounded-xl bg-sand-dark/60 px-3.5 py-3 text-sm text-ink-soft">
      Joining as <span class="font-semibold text-ink">{signedInName}</span>
    </p>
  {/if}
  <Button type="submit" size="lg" class="w-full" loading={loading}>
    Join the trip <ArrowRight class="size-4" />
  </Button>
</form>
