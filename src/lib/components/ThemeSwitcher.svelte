<script lang="ts">
  import { Check, Moon, Palette, Sun } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { applyTheme, chooseTheme, themeState, themes, toggleMode } from "$lib/theme.svelte";
  import { cn } from "$lib/utils";

  let { inline = false }: { inline?: boolean } = $props();

  let open = $state(false);

  onMount(() => {
    // Re-apply so the meta theme-color matches the saved theme on first paint.
    applyTheme();
  });
</script>

<div class={inline ? "relative" : "fixed bottom-5 left-5 z-50 no-print"}>
  {#if open}
    <button
      type="button"
      class="fixed inset-0 z-40 cursor-default"
      aria-label="Close theme switcher"
      onclick={() => (open = false)}
    ></button>
    <div
      class={cn(
        "z-50 w-64 rounded-3xl border border-outline-variant bg-surface-high p-2 shadow-2xl",
        inline
          ? "absolute right-0 top-full mt-2"
          : "absolute bottom-14 left-0",
      )}
    >
      <div class="flex items-center justify-between px-2.5 py-2">
        <div>
          <p class="text-sm font-semibold text-on-surface">Appearance</p>
          <p class="text-[11px] text-on-surface-variant">Material 3 color schemes</p>
        </div>
        <button
          type="button"
          onclick={toggleMode}
          class="grid size-9 place-items-center rounded-full bg-secondary-container text-on-secondary-container transition hover:opacity-85"
          aria-label={themeState.mode === "light" ? "Switch to dark mode" : "Switch to light mode"}
          title={themeState.mode === "light" ? "Dark mode" : "Light mode"}
        >
          {#if themeState.mode === "light"}<Moon class="size-4" />{:else}<Sun class="size-4" />{/if}
        </button>
      </div>

      <div class="mt-1 space-y-1">
        {#each themes as item (item.id)}
          <button
            type="button"
            onclick={() => chooseTheme(item.id)}
            class={cn(
              "flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-xs transition",
              themeState.theme === item.id
                ? "bg-primary-container text-on-primary-container"
                : "text-on-surface-variant hover:bg-surface-container-highest",
            )}
          >
            <span
              class="size-4 shrink-0 rounded-full ring-1 ring-on-surface/15"
              style={`background-color: ${item.seed}`}
            ></span>
            <span class="flex-1 font-medium">{item.label}</span>
            {#if themeState.theme === item.id}<Check class="size-4" />{/if}
          </button>
        {/each}
      </div>

      <p class="px-2.5 pb-1 pt-2 text-[10px] text-on-surface-variant">
        {themeState.mode === "light" ? "Light" : "Dark"} mode · saved on this device
      </p>
    </div>
  {/if}

  <button
    type="button"
    onclick={() => (open = !open)}
    class={cn(
      "relative grid place-items-center rounded-full bg-primary-container text-on-primary-container transition hover:scale-105 active:scale-95",
      inline ? "size-10 shadow-sm" : "z-50 size-12 shadow-lg",
    )}
    aria-label="Change theme"
    title="Change theme"
  >
    <Palette class="size-5" />
  </button>
</div>