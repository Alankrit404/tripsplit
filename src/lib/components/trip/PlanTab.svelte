<script lang="ts">
  import {
    Check,
    Loader2,
    MapPin,
    Plus,
    RotateCcw,
    Send,
    Sparkles,
  } from "@lucide/svelte";
  import { onMount, tick } from "svelte";
  import { toast } from "svelte-sonner";
  import { api } from "$lib/client";
  import type {
    AssistantProposal,
    AssistantReply,
    PlaceKind,
    TripState,
  } from "$lib/types";
  import { cn } from "$lib/utils";
  import Badge from "$lib/components/Badge.svelte";
  import Button from "$lib/components/Button.svelte";
  import Card from "$lib/components/Card.svelte";

  type ChatMessage = {
    id: string;
    role: "user" | "assistant";
    text: string;
    proposals: AssistantProposal[];
    error?: boolean;
  };

  type InlineToken = { kind: "text" | "bold" | "italic" | "code"; text: string };

  const KIND_META: Record<PlaceKind, { label: string; emoji: string }> = {
    sight: { label: "See", emoji: "🏛️" },
    food: { label: "Eat", emoji: "🍽️" },
    stay: { label: "Stay", emoji: "🛏️" },
    activity: { label: "Do", emoji: "🎟️" },
    transport: { label: "Move", emoji: "🚕" },
    other: { label: "Stop", emoji: "📍" },
  };

  let {
    tripState,
    canEdit,
    refresh,
    initialPrompt = null,
    onPromptConsumed,
  }: {
    tripState: TripState;
    canEdit: boolean;
    refresh: () => Promise<unknown>;
    initialPrompt?: string | null;
    onPromptConsumed?: () => void;
  } = $props();

  let messages = $state<ChatMessage[]>([]);
  let interactionId = $state<string | null>(null);
  let input = $state("");
  let sending = $state(false);
  let adding = $state<string | null>(null);
  let scroller = $state<HTMLDivElement | null>(null);
  let hydrated = $state(false);
  let loadedTripId = "";

  let sequence = 0;
  function nextId(): string {
    sequence += 1;
    return `m${sequence}-${Date.now()}`;
  }

  function storageKey(tripId: string): string {
    return `tripsplit:assistant:${tripId}`;
  }

  function hydrate(tripId: string) {
    loadedTripId = tripId;
    try {
      const raw = window.sessionStorage.getItem(storageKey(tripId));
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        messages?: ChatMessage[];
        interactionId?: string | null;
      };
      if (Array.isArray(saved.messages)) {
        messages = saved.messages
          .filter(
            (message) => message && (message.role === "user" || message.role === "assistant"),
          )
          .map((message) => ({
            ...message,
            proposals: Array.isArray(message.proposals) ? message.proposals : [],
          }));
      }
      interactionId = typeof saved.interactionId === "string" ? saved.interactionId : null;
    } catch {
      // Ignore a corrupt saved thread and start clean.
    }
  }

  onMount(() => {
    hydrate(tripState.trip.id);
    hydrated = true;
    void scrollDown();
    if (initialPrompt) {
      const prompt = initialPrompt;
      onPromptConsumed?.();
      void send(prompt);
    }
  });

  // A prompt can also arrive while the tab is already mounted.
  $effect(() => {
    if (!hydrated) return;
    const prompt = initialPrompt;
    if (!prompt) return;
    onPromptConsumed?.();
    void send(prompt);
  });

  $effect(() => {
    if (!hydrated) return;
    const tripId = tripState.trip.id;
    if (tripId !== loadedTripId) {
      hydrate(tripId);
      return;
    }
    try {
      window.sessionStorage.setItem(
        storageKey(tripId),
        JSON.stringify({ messages, interactionId }),
      );
    } catch {
      // Storage can be full or blocked; the thread still works in memory.
    }
  });

  const routeNames = $derived(
    new Set(tripState.stops.map((stop) => stop.name.trim().toLowerCase())),
  );

  const lastStopName = $derived(
    tripState.stops.length > 0
      ? tripState.stops[tripState.stops.length - 1].name
      : tripState.trip.destination,
  );

  const starters = $derived([
    {
      label: `Plan our days in ${tripState.trip.destination}`,
      prompt:
        "Plan a day-by-day itinerary for our trip. Keep a relaxed pace and build it around the stops already on our route.",
    },
    {
      label: `Best of ${tripState.trip.destination}`,
      prompt: `What are the best things to see and do in ${tripState.trip.destination} for our group? Give me the shortlist, not a guidebook.`,
    },
    {
      label: `Food near ${lastStopName}`,
      prompt: `Suggest places to eat near ${lastStopName}, including local dishes we should not miss.`,
    },
    {
      label: "Hidden gems",
      prompt: `Suggest lesser-known places around ${lastStopName} that most tourists miss.`,
    },
  ]);

  async function scrollDown() {
    await tick();
    scroller?.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
  }

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || sending) return;

    input = "";
    messages = [...messages, { id: nextId(), role: "user", text: content, proposals: [] }];
    sending = true;
    await scrollDown();

    try {
      const reply = await api<AssistantReply>(
        `/api/trips/${tripState.trip.id}/assistant`,
        {
          method: "POST",
          body: JSON.stringify({ message: content, interactionId }),
        },
      );
      interactionId = reply.interactionId;
      messages = [
        ...messages,
        {
          id: nextId(),
          role: "assistant",
          text: reply.message,
          proposals: reply.proposals ?? [],
        },
      ];
    } catch (error) {
      messages = [
        ...messages,
        {
          id: nextId(),
          role: "assistant",
          text:
            error instanceof Error
              ? error.message
              : "The assistant could not answer just now. Please try again.",
          proposals: [],
          error: true,
        },
      ];
    } finally {
      sending = false;
      await scrollDown();
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    void send();
  }

  function reset() {
    messages = [];
    interactionId = null;
    try {
      window.sessionStorage.removeItem(storageKey(tripState.trip.id));
    } catch {
      // Nothing to clean up.
    }
    void scrollDown();
  }

  async function addStop(proposal: AssistantProposal) {
    if (!canEdit || adding) return;
    adding = proposal.id;
    try {
      await api(`/api/trips/${tripState.trip.id}/stops`, {
        method: "POST",
        body: JSON.stringify({
          name: proposal.name,
          lat: proposal.lat,
          lng: proposal.lng,
          notes: proposal.notes,
          position: tripState.stops.length,
        }),
      });
      await refresh();
      toast.success(`${proposal.name} added to the route`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add the stop");
    } finally {
      adding = null;
    }
  }

  function isOnRoute(proposal: AssistantProposal): boolean {
    return routeNames.has(proposal.name.trim().toLowerCase());
  }

  function inlineTokens(text: string): InlineToken[] {
    const tokens: InlineToken[] = [];
    const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      if (match.index > last) {
        tokens.push({ kind: "text", text: text.slice(last, match.index) });
      }
      const raw = match[0];
      if (raw.startsWith("**")) {
        tokens.push({ kind: "bold", text: raw.slice(2, -2) });
      } else if (raw.startsWith("`")) {
        tokens.push({ kind: "code", text: raw.slice(1, -1) });
      } else {
        tokens.push({ kind: "italic", text: raw.slice(1, -1) });
      }
      last = match.index + raw.length;
    }
    if (last < text.length) tokens.push({ kind: "text", text: text.slice(last) });
    return tokens;
  }

  function cleanLine(line: string): string {
    return line.replace(/^#{1,6}\s*/, "").replace(/\*\*/g, "");
  }

  const bullets = /^\s*[-*•]\s+/;
  const headings = /^#{1,6}\s+/;
</script>

{#snippet inlineText(text: string)}
  {#each inlineTokens(text) as token}
    {#if token.kind === "bold"}
      <strong class="font-semibold text-ink">{token.text}</strong>
    {:else if token.kind === "italic"}
      <em>{token.text}</em>
    {:else if token.kind === "code"}
      <code class="rounded bg-sand-dark px-1 py-0.5 font-mono text-[0.85em]">{token.text}</code>
    {:else}{token.text}{/if}
  {/each}
{/snippet}

<div class="space-y-5">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="font-display text-3xl leading-tight">Plan with AI</h2>
        <Badge tone="teal">
          <Sparkles class="size-3" /> Gemini
        </Badge>
      </div>
      <p class="mt-0.5 text-sm text-ink-soft">
        Ask about places, food and days. Nothing touches the route until you tap Add stop.
      </p>
    </div>
    {#if messages.length > 0}
      <Button variant="ghost" size="sm" onclick={reset} disabled={sending}>
        <RotateCcw class="size-4" /> New chat
      </Button>
    {/if}
  </div>

  <Card class="overflow-hidden">
    <div
      bind:this={scroller}
      class="max-h-[58vh] min-h-[340px] overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5"
    >
      {#if messages.length === 0}
        <div class="mx-auto flex max-w-xl flex-col items-center px-2 py-8 text-center sm:py-12">
          <span class="grid size-12 place-items-center rounded-2xl bg-teal-soft text-teal">
            <Sparkles class="size-6" />
          </span>
          <h3 class="mt-4 font-display text-2xl leading-tight">Where next?</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-ink-soft">
            I can read this trip's route, dates and spend. Ask for things to do, places to eat, or a
            day-by-day plan — then add any suggestion to the route in one tap.
          </p>
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            {#each starters as starter (starter.label)}
              <button
                type="button"
                onclick={() => send(starter.prompt)}
                class="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:border-teal/40 hover:bg-teal-soft/40 hover:text-teal"
              >
                {starter.label}
              </button>
            {/each}
          </div>
        </div>
      {:else}
        <div class="space-y-5">
          {#each messages as message (message.id)}
            {#if message.role === "user"}
              <div class="flex justify-end">
                <div
                  class="max-w-[85%] rounded-2xl rounded-br-md bg-teal px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-sm"
                >
                  {message.text}
                </div>
              </div>
            {:else}
              <div class="flex gap-2.5">
                <span
                  class={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full",
                    message.error
                      ? "bg-tertiary-container text-on-tertiary-container"
                      : "bg-teal-soft text-teal",
                  )}
                >
                  <Sparkles class="size-3.5" />
                </span>
                <div class="min-w-0 flex-1">
                  <div class="space-y-1 text-sm leading-relaxed text-ink">
                    {#each message.text.split("\n") as line, index (index)}
                      {#if line.trim() === ""}
                        <div class="h-1.5"></div>
                      {:else if bullets.test(line)}
                        <div class="flex gap-2">
                          <span class="mt-[7px] size-1.5 shrink-0 rounded-full bg-teal/60"></span>
                          <p class="min-w-0 flex-1">
                            {@render inlineText(line.replace(bullets, ""))}
                          </p>
                        </div>
                      {:else if headings.test(line)}
                        <p class="pt-1 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                          {cleanLine(line)}
                        </p>
                      {:else}
                        <p>
                          {@render inlineText(line)}
                        </p>
                      {/if}
                    {/each}
                  </div>

                  {#if message.proposals.length > 0}
                    <div class="mt-3 grid gap-2 sm:grid-cols-2">
                      {#each message.proposals as proposal (proposal.id)}
                        {@const meta = KIND_META[proposal.kind] ?? KIND_META.sight}
                        {@const onRoute = isOnRoute(proposal)}
                        <div
                          class={cn(
                            "flex flex-col rounded-xl border bg-white p-3 transition",
                            onRoute ? "border-teal/30 bg-teal-soft/20" : "border-line",
                          )}
                        >
                          <div class="flex items-start gap-2">
                            <span class="text-base leading-none">{meta.emoji}</span>
                            <div class="min-w-0 flex-1">
                              <p class="truncate text-sm font-semibold text-ink">
                                {proposal.name}
                              </p>
                              <p class="mt-0.5 flex items-center gap-1 text-[10px] text-ink-soft">
                                {meta.label}
                                {#if proposal.lat !== null && proposal.lng !== null}
                                  <span class="inline-flex items-center gap-0.5">
                                    <MapPin class="size-2.5" /> pinned
                                  </span>
                                {/if}
                              </p>
                            </div>
                          </div>

                          <p class="mt-2 flex-1 text-xs leading-relaxed text-ink-soft">
                            {proposal.reason}
                          </p>
                          {#if proposal.notes}
                            <p class="mt-1.5 text-[11px] leading-relaxed text-ink-soft/80">
                              {proposal.notes}
                            </p>
                          {/if}

                          <div class="mt-2.5">
                            {#if onRoute}
                              <span
                                class="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-soft px-2.5 text-[11px] font-semibold text-teal"
                              >
                                <Check class="size-3.5" /> On route
                              </span>
                            {:else if canEdit}
                              <button
                                type="button"
                                onclick={() => addStop(proposal)}
                                disabled={adding !== null}
                                class="inline-flex h-8 items-center gap-1 rounded-lg bg-teal px-2.5 text-[11px] font-semibold text-white transition hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {#if adding === proposal.id}
                                  <Loader2 class="size-3.5 animate-spin" /> Adding…
                                {:else}
                                  <Plus class="size-3.5" /> Add stop
                                {/if}
                              </button>
                            {:else}
                              <span
                                class="inline-flex h-8 items-center gap-1 rounded-lg bg-sand-dark px-2.5 text-[11px] font-medium text-ink-soft"
                              >
                                Route locked
                              </span>
                            {/if}
                          </div>
                        </div>
                      {/each}
                    </div>
                  {/if}
                </div>
              </div>
            {/if}
          {/each}

          {#if sending}
            <div class="flex gap-2.5">
              <span class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-teal-soft text-teal">
                <Sparkles class="size-3.5 animate-pulse" />
              </span>
              <div class="flex items-center gap-2 pt-1.5 text-xs text-ink-soft">
                <Loader2 class="size-3.5 animate-spin" />
                Reading the route and checking places…
              </div>
            </div>
          {/if}
        </div>
      {/if}
    </div>

    <form
      class="border-t border-line bg-white px-3 py-3 sm:px-4"
      onsubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <div class="flex items-end gap-2">
        <textarea
          bind:value={input}
          onkeydown={onKeydown}
          rows="1"
          maxlength={1200}
          placeholder={tripState.stops.length > 0
            ? `Ask about ${lastStopName}, food, or a day plan…`
            : "Ask where to go, what to see, or how to plan the days…"}
          class="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-soft/50 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
        ></textarea>
        <Button
          type="submit"
          disabled={!input.trim() || sending}
          loading={sending}
          class="shrink-0"
          title="Send"
        >
          {#if !sending}<Send class="size-4" />{/if}
          <span class="sr-only sm:not-sr-only">Send</span>
        </Button>
      </div>
      <p class="mt-2 text-[10px] leading-snug text-ink-soft">
        Gemini can be wrong about opening hours, prices and closures — double-check before you go.
        Enter sends, Shift + Enter adds a line.
      </p>
    </form>
  </Card>
</div>
