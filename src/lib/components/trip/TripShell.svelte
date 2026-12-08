<script lang="ts">
  import {
    ArrowLeft,
    FileText,
    LayoutDashboard,
    Lock,
    MapPin,
    Plus,
    Receipt,
    Route as RouteIcon,
    Settings2,
    Share2,
    Sparkles,
    UserRound,
    Wallet,
    Wifi,
  } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import { copyText } from "$lib/client";
  import { formatDate } from "$lib/format";
  import type { StateExpense, StateStop, TripState } from "$lib/types";
  import { cn } from "$lib/utils";
  import Avatar from "$lib/components/Avatar.svelte";
  import Button from "$lib/components/Button.svelte";
  import AccountMenu from "$lib/components/AccountMenu.svelte";
  import OverviewTab from "$lib/components/trip/OverviewTab.svelte";
  import RouteTab from "$lib/components/trip/RouteTab.svelte";
  import PlanTab from "$lib/components/trip/PlanTab.svelte";
  import ExpensesTab from "$lib/components/trip/ExpensesTab.svelte";
  import BalancesTab from "$lib/components/trip/BalancesTab.svelte";
  import ReportTab from "$lib/components/trip/ReportTab.svelte";
  import ExpenseDialog from "$lib/components/trip/ExpenseDialog.svelte";
  import MembersDialog from "$lib/components/trip/MembersDialog.svelte";
  import SettingsDialog from "$lib/components/trip/SettingsDialog.svelte";
  import LeaveTripDialog from "$lib/components/trip/LeaveTripDialog.svelte";

  type TabKey = "overview" | "route" | "plan" | "expenses" | "balances" | "report";

  const TABS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "route", label: "Route", icon: RouteIcon },
    { key: "plan", label: "Plan", icon: Sparkles },
    { key: "expenses", label: "Expenses", icon: Receipt },
    { key: "balances", label: "Balances", icon: Wallet },
    { key: "report", label: "Report", icon: FileText },
  ];

  let { initialState }: { initialState: TripState } = $props();

  // svelte-ignore state_referenced_locally
  let tripState = $state<TripState>(initialState);
  let syncing = $state(false);
  let tab = $state<TabKey>("overview");
  let expenseOpen = $state(false);
  let editingExpense = $state<StateExpense | null>(null);
  let membersOpen = $state(false);
  let settingsOpen = $state(false);
  let leaveOpen = $state(false);
  let planPrompt = $state<string | null>(null);
  let planMounted = $state(false);

  $effect(() => {
    if (tab === "plan") planMounted = true;
  });

  function askAboutStop(stop: StateStop) {
    planPrompt = `Suggest places to visit, eat and stay around ${stop.name}. Build on what is already on our route.`;
    tab = "plan";
  }

  function openLeave() {
    membersOpen = false;
    settingsOpen = false;
    leaveOpen = true;
  }

  // Re-sync if SvelteKit loads a different trip into the same component instance.
  $effect(() => {
    tripState = initialState;
  });

  const meMember = $derived(tripState.members.find((member) => member.id === tripState.me.memberId));
  const canEdit = $derived(tripState.trip.status === "active" && tripState.me.isActive);

  async function refresh() {
    syncing = true;
    try {
      const response = await fetch(`/api/trips/${tripState.trip.id}`, { cache: "no-store" });
      if (!response.ok) return;
      const payload = (await response.json()) as TripState;
      if (payload?.trip) tripState = payload;
    } catch {
      // Keep the last good tripState; the next poll will retry.
    } finally {
      syncing = false;
    }
  }

  onMount(() => {
    // Poll only while the tab is visible; background tabs waste requests and
    // battery. Coming back to the tab triggers an immediate refresh.
    const tick = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const interval = window.setInterval(tick, 4500);
    const onFocus = () => refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  });

  function openAdd() {
    editingExpense = null;
    expenseOpen = true;
  }

  function openEdit(expense: StateExpense) {
    editingExpense = expense;
    expenseOpen = true;
  }

  async function shareInvite() {
    const url = `${window.location.origin}/join?code=${tripState.trip.joinCode}`;
    try {
      await copyText(url);
      toast.success("Invite link copied — send it to the group");
    } catch {
      toast.error("Could not copy the link");
    }
  }
</script>

<div class="min-h-screen bg-sand">
  <header class="sticky top-0 z-40 border-b border-line/80 bg-sand/90 backdrop-blur">
    <div class="mx-auto flex h-14 max-w-6xl items-center gap-1.5 px-2.5 sm:h-16 sm:gap-3 sm:px-6">
      <a
        href="/dashboard"
        class="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink"
        aria-label="Back to dashboard"
      >
        <ArrowLeft class="size-4" />
      </a>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <h1 class="truncate text-sm font-semibold tracking-tight text-ink sm:text-base">
            {tripState.trip.name}
          </h1>
          <span
            class={cn(
              "hidden items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide sm:inline-flex",
              tripState.trip.status === "closed"
                ? "bg-tertiary-container text-on-tertiary-container"
                : "bg-primary-container text-on-primary-container",
            )}
          >
            <span
              class={cn(
                "size-1.5 rounded-full",
                tripState.trip.status === "closed" ? "bg-tertiary" : "animate-pulse bg-primary",
              )}
            ></span>
            {tripState.trip.status === "closed" ? "Closed" : "Live"}
          </span>
          {#if syncing}
            <span class="hidden items-center gap-1 text-[9px] text-ink-soft lg:inline-flex">
              <Wifi class="size-3 animate-pulse" /> syncing
            </span>
          {/if}
        </div>
        <p class="flex items-center gap-1 truncate text-[10px] text-ink-soft sm:text-[11px]">
          <MapPin class="size-2.5 shrink-0" />
          {tripState.trip.origin} → {tripState.trip.destination}
          <span class="hidden sm:inline">
            {" "}· {formatDate(tripState.trip.startDate)} – {formatDate(tripState.trip.endDate)}
          </span>
        </p>
      </div>

      <button
        type="button"
        onclick={() => (membersOpen = true)}
        class="hidden -space-x-2 rounded-full px-1 py-1 transition hover:bg-ink/5 md:flex"
        aria-label="View members"
      >
        {#each tripState.members.slice(0, 4) as member (member.id)}
          <Avatar
            name={member.name}
            color={member.avatarColor}
            size="xs"
            class={cn("ring-2 ring-sand", member.leftAt && "opacity-50")}
          />
        {/each}
        {#if tripState.members.length > 4}
          <span
            class="grid size-6 place-items-center rounded-full bg-sand-dark text-[9px] font-bold text-ink-soft ring-2 ring-sand"
          >
            +{tripState.members.length - 4}
          </span>
        {/if}
      </button>

      <Button variant="secondary" size="sm" onclick={shareInvite} class="hidden h-9 sm:inline-flex">
        <Share2 class="size-3.5" /> Invite
      </Button>
      <button
        type="button"
        onclick={shareInvite}
        class="grid size-8 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink sm:hidden"
        aria-label="Copy invite link"
      >
        <Share2 class="size-4" />
      </button>
      <button
        type="button"
        onclick={() => (settingsOpen = true)}
        class="grid size-8 place-items-center rounded-full text-ink-soft transition hover:bg-ink/5 hover:text-ink"
        aria-label="Trip settings"
      >
        <Settings2 class="size-4" />
      </button>
      <AccountMenu
        name={tripState.me.name}
        avatarColor={meMember?.avatarColor ?? "teal"}
        upiId={tripState.me.upiId}
      />
    </div>
  </header>

  <nav class="sticky top-14 z-30 hidden border-b border-line/80 bg-sand/90 backdrop-blur sm:top-16 sm:block">
    <div class="mx-auto flex max-w-6xl gap-1 px-4 sm:px-6">
      {#each TABS as item (item.key)}
        {@const Icon = item.icon}
        {@const active = tab === item.key}
        <button
          type="button"
          onclick={() => (tab = item.key)}
          aria-current={active ? "page" : undefined}
          class={cn(
            "relative inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium transition",
            active ? "text-teal" : "text-ink-soft hover:text-ink",
          )}
        >
          <Icon class="size-3.5" />
          {item.label}
          {#if active}
            <span class="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-teal"></span>
          {/if}
          {#if item.key === "balances" && tripState.settlement.length > 0}
            <span
              class="ml-0.5 grid size-4 place-items-center rounded-full bg-coral text-[8px] font-bold text-white"
            >
              {tripState.settlement.length}
            </span>
          {/if}
        </button>
      {/each}
      <div class="ml-auto flex items-center py-2">
        <button
          type="button"
          onclick={openAdd}
          disabled={!canEdit}
          class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal px-3 text-[11px] font-semibold text-white transition hover:bg-teal-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus class="size-3.5" /> Add expense
        </button>
      </div>
    </div>
  </nav>

  <main id="main-content" class="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 sm:pb-12 sm:pt-6">
    {#if tripState.trip.status === "closed"}
      <div class="mb-4 flex items-center gap-2.5 rounded-xl border border-coral/20 bg-coral-soft px-3.5 py-2.5">
        <Lock class="size-4 shrink-0 m3-balance-owe" />
        <p class="flex-1 text-[11px] leading-snug m3-balance-owe sm:text-xs">
          This trip is closed and read-only. The report is marked final.
        </p>
        {#if tripState.me.role === "admin"}
          <button
            type="button"
            onclick={() => (settingsOpen = true)}
            class="shrink-0 text-[11px] font-semibold m3-balance-owe underline-offset-2 hover:underline"
          >
            Reopen
          </button>
        {/if}
      </div>
    {/if}

    {#if !tripState.me.isActive}
      <div class="mb-4 flex items-center gap-2.5 rounded-xl border border-outline-variant bg-tertiary-container px-3.5 py-2.5">
        <UserRound class="size-4 shrink-0 text-on-tertiary-container" />
        <p class="text-[11px] leading-snug text-on-tertiary-container sm:text-xs">
          {#if tripState.me.removedAt}
            You were removed from this trip. Only an admin can add you back.
          {:else}
            You have left this trip — rejoin anytime with the trip code, or ask an admin to add
            you back.
          {/if}
          {" "}You can still see everything until then.
        </p>
      </div>
    {/if}

    {#if tab === "overview"}
      <OverviewTab
        {tripState}
        onAddExpense={openAdd}
        onOpenMembers={() => (membersOpen = true)}
        onGoTo={(next) => (tab = next)}
      />
    {:else if tab === "route"}
      <RouteTab {tripState} refresh={refresh} onAskAi={askAboutStop} />
    {:else if tab === "expenses"}
      <ExpensesTab {tripState} onAdd={openAdd} onEdit={openEdit} refresh={refresh} />
    {:else if tab === "balances"}
      <BalancesTab {tripState} refresh={refresh} />
    {:else if tab === "report"}
      <ReportTab {tripState} onOpenSettings={() => (settingsOpen = true)} />
    {/if}

    {#if planMounted}
      <div class={tab === "plan" ? "" : "hidden"}>
        <PlanTab
          {tripState}
          {canEdit}
          {refresh}
          initialPrompt={planPrompt}
          onPromptConsumed={() => (planPrompt = null)}
        />
      </div>
    {/if}
  </main>

  {#if canEdit}
    <button
      type="button"
      onclick={openAdd}
      class="fixed bottom-20 right-4 z-30 grid size-[52px] place-items-center rounded-full bg-teal text-white shadow-xl shadow-teal/30 transition hover:bg-teal-dark active:scale-95 sm:hidden"
      aria-label="Add expense"
    >
      <Plus class="size-5" />
    </button>
  {/if}

  <nav
    class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
  >
    <div class="grid grid-cols-6">
      {#each TABS as item (item.key)}
        {@const Icon = item.icon}
        {@const active = tab === item.key}
        <button
          type="button"
          onclick={() => (tab = item.key)}
          aria-current={active ? "page" : undefined}
          class={cn(
            "relative flex flex-col items-center gap-0.5 py-2 text-[9px] font-medium transition",
            active ? "text-teal" : "text-ink-soft",
          )}
        >
          <Icon class={cn("size-[18px]", active && "stroke-[2.4]")} />
          {item.label}
          {#if active}
            <span class="absolute inset-x-5 top-0 h-0.5 rounded-full bg-teal"></span>
          {/if}
          {#if item.key === "balances" && tripState.settlement.length > 0}
            <span
              class="absolute right-3 top-1.5 grid size-3.5 place-items-center rounded-full bg-coral text-[7px] font-bold text-white"
            >
              {tripState.settlement.length}
            </span>
          {/if}
        </button>
      {/each}
    </div>
  </nav>

  <ExpenseDialog
    open={expenseOpen}
    onClose={() => (expenseOpen = false)}
    {tripState}
    expense={editingExpense}
    onSaved={refresh}
  />
  <MembersDialog
    open={membersOpen}
    onClose={() => (membersOpen = false)}
    {tripState}
    refresh={refresh}
    onLeave={openLeave}
  />
  <SettingsDialog
    open={settingsOpen}
    onClose={() => (settingsOpen = false)}
    {tripState}
    refresh={refresh}
    onOpenMembers={() => {
      settingsOpen = false;
      membersOpen = true;
    }}
    onLeave={openLeave}
  />
  <LeaveTripDialog
    open={leaveOpen}
    onClose={() => (leaveOpen = false)}
    {tripState}
    refresh={refresh}
  />
</div>
