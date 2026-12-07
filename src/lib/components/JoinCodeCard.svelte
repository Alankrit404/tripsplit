<script lang="ts">
  import { ArrowRight, Ticket } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import { inputClass } from "$lib/ui";
  import Button from "$lib/components/Button.svelte";

  let code = $state("");
  let loading = $state(false);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    loading = true;
    try {
      const result = await api<{ tripId: string }>("/api/trips/join", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      await goto(`/trips/${result.tripId}`, { invalidateAll: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join the trip");
      loading = false;
    }
  }
</script>

<form onsubmit={submit} class="flex gap-2">
  <div class="relative flex-1">
    <Ticket class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
    <input
      bind:value={code}
      oninput={() => (code = code.toUpperCase())}
      placeholder="Trip code"
      maxlength={10}
      required
      class={`${inputClass} pl-9 font-mono uppercase tracking-widest`}
    />
  </div>
  <Button type="submit" loading={loading} class="shrink-0">
    Join <ArrowRight class="size-4" />
  </Button>
</form>
