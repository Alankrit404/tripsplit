"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ChevronDown,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Route,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { formatDateTime, fromDateTimeInput, toDateTimeInput } from "@/lib/format";
import { formatMoney, minorToInput, parseAmountToMinor } from "@/lib/money";
import { MODE_META, type StateLeg, type StateStop, type TravelMode, type TripState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, Button, Card, Input, Label, Modal, Textarea } from "@/components/ui";
import { TripMap } from "@/components/trip/trip-map";

type GeoResult = { name: string; label: string; lat: number; lng: number };

export function RouteTab({
  state,
  refresh,
}: {
  state: TripState;
  refresh: () => Promise<unknown>;
}) {
  const [stopOpen, setStopOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<StateStop | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const legsByFrom = useMemo(
    () => new Map(state.legs.map((leg) => [leg.fromStopId, leg])),
    [state.legs],
  );

  async function reorder(stopId: string, direction: -1 | 1) {
    const index = state.stops.findIndex((stop) => stop.id === stopId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= state.stops.length) return;
    const ids = state.stops.map((stop) => stop.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusy("reorder");
    try {
      await api(`/api/trips/${state.trip.id}/stops/reorder`, {
        method: "POST",
        body: JSON.stringify({ stopIds: ids, version: state.trip.version }),
      });
      toast.success("Route reordered");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reorder the route");
    } finally {
      setBusy(null);
    }
  }

  async function removeStop(stop: StateStop) {
    if (state.stops.length <= 2) {
      toast.error("A route needs at least two stops");
      return;
    }
    if (!window.confirm(`Remove ${stop.name} from the route?`)) return;
    setBusy(stop.id);
    try {
      await api(`/api/trips/${state.trip.id}/stops/${stop.id}`, { method: "DELETE" });
      toast.success(`${stop.name} removed`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the stop");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl leading-tight">The route</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {state.stops.length} stops ·{" "}
            {state.legs.length} {state.legs.length === 1 ? "leg" : "legs"} ·{" "}
            {state.legs.reduce((acc, leg) => acc + (leg.distanceKm ?? 0), 0).toLocaleString("en-IN")} km
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingStop(null);
            setStopOpen(true);
          }}
          className="hidden sm:inline-flex"
        >
          <Plus className="size-4" /> Add stop
        </Button>
      </div>

      <TripMap stops={state.stops} height={220} />

      <div>
        {state.stops.map((stop, index) => {
          const leg = legsByFrom.get(stop.id);
          const isFirst = index === 0;
          const isLast = index === state.stops.length - 1;
          const stayMin =
            stop.arriveAt && stop.departAt
              ? Math.round(
                  (new Date(stop.departAt).getTime() - new Date(stop.arriveAt).getTime()) /
                    60_000,
                )
              : null;
          const stayLabel =
            stayMin !== null && stayMin >= 0
              ? `${Math.floor(stayMin / 60)}h${stayMin % 60 ? ` ${stayMin % 60}m` : ""}`
              : null;
          return (
            <div key={stop.id}>
              <div className="relative flex gap-3">
                <div className="flex w-7 shrink-0 flex-col items-center">
                  <span
                    className={cn(
                      "z-10 grid size-7 place-items-center rounded-full border-2 text-[10px] font-bold",
                      isFirst
                        ? "border-teal bg-teal text-white"
                        : isLast
                          ? "border-coral bg-coral text-white"
                          : "border-teal/40 bg-white text-teal",
                    )}
                  >
                    {index + 1}
                  </span>
                  {!isLast ? (
                    <span className="w-0 flex-1 border-l-2 border-dashed border-teal/25" />
                  ) : null}
                </div>

                <Card className="mb-3 flex-1 overflow-hidden">
                  <div className="flex items-start gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-ink">{stop.name}</h3>
                        {isFirst ? <Badge tone="teal">Start</Badge> : null}
                        {isLast ? <Badge tone="coral">Finish</Badge> : null}
                        {!stop.lat ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-700">
                            <MapPin className="size-2.5" /> no map pin
                          </span>
                        ) : null}
                      </div>
                      {stop.arriveAt || stop.departAt ? (
                        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-soft">
                          {stop.arriveAt ? (
                            <span className="inline-flex items-center gap-1">
                              <CalendarClock className="size-3" /> in{" "}
                              {formatDateTime(stop.arriveAt)}
                            </span>
                          ) : null}
                          {stop.departAt ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" /> out{" "}
                              {formatDateTime(stop.departAt)}
                            </span>
                          ) : null}
                          {stayLabel ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" /> stay {stayLabel}
                            </span>
                          ) : null}
                        </p>
                      ) : null}
                      {stop.notes ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                          {stop.notes}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => reorder(stop.id, -1)}
                        disabled={isFirst || busy !== null}
                        className="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-dark disabled:opacity-25"
                        aria-label={`Move ${stop.name} up`}
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorder(stop.id, 1)}
                        disabled={isLast || busy !== null}
                        className="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-dark disabled:opacity-25"
                        aria-label={`Move ${stop.name} down`}
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStop(stop);
                          setStopOpen(true);
                        }}
                        className="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-dark"
                        aria-label={`Edit ${stop.name}`}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStop(stop)}
                        disabled={state.stops.length <= 2 || busy !== null}
                        className="grid size-7 place-items-center rounded-lg text-ink-soft transition hover:bg-coral-soft hover:text-red-600 disabled:opacity-25"
                        aria-label={`Remove ${stop.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              </div>

              {leg ? (
                <div className="flex gap-3">
                  <div className="w-7 shrink-0" />
                  <LegCard
                    leg={leg}
                    state={state}
                    refresh={refresh}
                    className="mb-3 flex-1"
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="flex justify-center sm:hidden">
        <Button
          onClick={() => {
            setEditingStop(null);
            setStopOpen(true);
          }}
          className="w-full max-w-xs"
        >
          <Plus className="size-4" /> Add a stop
        </Button>
      </div>

      <StopDialog
        open={stopOpen}
        onClose={() => setStopOpen(false)}
        state={state}
        stop={editingStop}
        refresh={refresh}
      />
    </div>
  );
}

function LegCard({
  leg,
  state,
  refresh,
  className,
}: {
  leg: StateLeg;
  state: TripState;
  refresh: () => Promise<unknown>;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [distance, setDistance] = useState(leg.distanceKm?.toString() ?? "");
  const [duration, setDuration] = useState(leg.durationMin?.toString() ?? "");
  const [cost, setCost] = useState(leg.estCostMinor ? minorToInput(leg.estCostMinor) : "");
  const [saving, setSaving] = useState(false);

  async function setLegMode(nextMode: TravelMode) {
    if (nextMode === leg.mode) return;
    setSaving(true);
    try {
      await api(`/api/trips/${state.trip.id}/legs/${leg.id}`, {
        method: "PATCH",
        body: JSON.stringify({ mode: nextMode }),
      });
      toast.success(`Leg set to ${MODE_META[nextMode].label}`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the leg");
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      let costMinor: number | null = null;
      if (cost.trim()) costMinor = parseAmountToMinor(cost);
      const distanceValue = distance.trim() ? Number(distance) : null;
      if (distanceValue !== null && (!Number.isFinite(distanceValue) || distanceValue < 0)) {
        throw new Error("Enter a valid distance");
      }
      const durationValue = duration.trim() ? Math.round(Number(duration)) : null;
      if (durationValue !== null && (!Number.isFinite(durationValue) || durationValue < 0)) {
        throw new Error("Enter a valid duration");
      }
      await api(`/api/trips/${state.trip.id}/legs/${leg.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          distanceKm: distanceValue,
          durationMin: durationValue,
          estCostMinor: costMinor,
        }),
      });
      toast.success("Journey updated");
      setEditing(false);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the journey");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={cn("rounded-xl border border-line bg-white/70 px-3 py-2.5", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {(Object.keys(MODE_META) as TravelMode[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setLegMode(key)}
              disabled={saving}
              title={MODE_META[key].label}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[10px] font-medium transition",
                leg.mode === key
                  ? "border-teal bg-teal-soft text-teal-dark"
                  : "border-line bg-white text-ink-soft hover:border-ink/20",
              )}
            >
              <span>{MODE_META[key].emoji}</span>
              <span className="hidden sm:inline">{MODE_META[key].label}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-[10px] text-ink-soft">
          {leg.distanceKm ? <span>{leg.distanceKm} km</span> : null}
          {leg.durationMin ? <span>{Math.floor(leg.durationMin / 60)}h {leg.durationMin % 60}m</span> : null}
          {leg.estCostMinor ? (
            <span className="font-semibold text-ink">{formatMoney(leg.estCostMinor, state.trip.currency)}</span>
          ) : null}
          <button
            type="button"
            onClick={() => setEditing((value) => !value)}
            className="grid size-6 place-items-center rounded text-ink-soft hover:bg-sand-dark"
            aria-label="Edit journey details"
          >
            <ChevronDown className={cn("size-3.5 transition", editing && "rotate-180")} />
          </button>
        </div>
      </div>
      {editing ? (
        <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-dashed border-line pt-2.5 sm:grid-cols-4">
          <div>
            <Label className="text-[9px]">Distance (km)</Label>
            <Input
              inputMode="decimal"
              value={distance}
              onChange={(event) => setDistance(event.target.value)}
              placeholder="280"
              className="h-9 text-sm"
            />
          </div>
          <div>
            <Label className="text-[9px]">Duration (min)</Label>
            <Input
              inputMode="numeric"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              placeholder="270"
              className="h-9 text-sm"
            />
          </div>
          <div>
            <Label className="text-[9px]">Est. cost ({state.trip.currency})</Label>
            <Input
              inputMode="decimal"
              value={cost}
              onChange={(event) => setCost(event.target.value)}
              placeholder="3,600"
              className="h-9 text-sm"
            />
          </div>
          <div className="flex items-end gap-1.5">
            <Button size="sm" onClick={save} loading={saving} className="h-9 flex-1">
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
              className="h-9 px-2"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StopDialog({
  open,
  onClose,
  state,
  stop,
  refresh,
}: {
  open: boolean;
  onClose: () => void;
  state: TripState;
  stop: StateStop | null;
  refresh: () => Promise<unknown>;
}) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [arriveAt, setArriveAt] = useState("");
  const [departAt, setDepartAt] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [position, setPosition] = useState(state.stops.length);
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [saving, setSaving] = useState(false);
  const lastOpen = useRef(false);
  const skipSearch = useRef(true);

  useEffect(() => {
    if (open && !lastOpen.current) {
      lastOpen.current = true;
      skipSearch.current = true;
      if (stop) {
        setName(stop.name);
        setNotes(stop.notes ?? "");
        setArriveAt(toDateTimeInput(stop.arriveAt));
        setDepartAt(toDateTimeInput(stop.departAt));
        setLat(stop.lat);
        setLng(stop.lng);
        setPosition(stop.position);
      } else {
        setName("");
        setNotes("");
        setArriveAt("");
        setDepartAt("");
        setLat(null);
        setLng(null);
        setPosition(state.stops.length);
      }
      setResults([]);
      setShowResults(false);
      setSaving(false);
    }
    if (!open) lastOpen.current = false;
  }, [open, stop, state.stops.length]);

  useEffect(() => {
    if (!open || !showResults) return;
    if (skipSearch.current) {
      skipSearch.current = false;
      return;
    }
    const query = name.trim();
    if (query.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const handle = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
        const payload = (await response.json()) as { results?: GeoResult[] };
        setResults(payload.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [name, open, showResults]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        notes: notes.trim() || null,
        arriveAt: arriveAt ? fromDateTimeInput(arriveAt) : null,
        departAt: departAt ? fromDateTimeInput(departAt) : null,
        lat,
        lng,
      };
      if (stop) {
        await api(`/api/trips/${state.trip.id}/stops/${stop.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Stop updated");
      } else {
        await api(`/api/trips/${state.trip.id}/stops`, {
          method: "POST",
          body: JSON.stringify({ ...payload, position }),
        });
        toast.success(`${name.trim()} added to the route`);
      }
      await refresh();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the stop");
      setSaving(false);
    }
  }

  function chooseResult(result: GeoResult) {
    skipSearch.current = true;
    setName(result.name);
    setLat(result.lat);
    setLng(result.lng);
    setShowResults(false);
    setResults([]);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={stop ? `Edit ${stop.name}` : "Add a stop"}
      description={
        stop
          ? "Update the name, timing or notes for this stop."
          : "Search for a place to pin it on the map, then drop it into the route."
      }
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="stop-form" loading={saving}>
            <MapPin className="size-4" /> {stop ? "Save stop" : "Add stop"}
          </Button>
        </div>
      }
    >
      <form id="stop-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="stop-name">Place name</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <Input
              id="stop-name"
              required
              maxLength={80}
              autoComplete="off"
              placeholder="Jaipur"
              className="pl-9"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setShowResults(true);
                setLat(null);
                setLng(null);
              }}
              onFocus={() => setShowResults(true)}
            />
            {showResults && (searching || results.length > 0) ? (
              <div className="absolute left-0 right-0 top-12 z-20 max-h-56 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-xl">
                {searching && results.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-ink-soft">Searching…</p>
                ) : null}
                {results.map((result) => (
                  <button
                    key={`${result.lat}-${result.lng}-${result.label}`}
                    type="button"
                    onClick={() => chooseResult(result)}
                    className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-sand"
                  >
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-teal" />
                    <span>
                      <span className="block text-xs font-medium text-ink">{result.name}</span>
                      <span className="block text-[10px] leading-snug text-ink-soft">
                        {result.label}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {lat !== null && lng !== null ? (
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-teal">
              <MapPin className="size-3" /> Pinned at {lat.toFixed(3)}, {lng.toFixed(3)}
              <button
                type="button"
                onClick={() => {
                  setLat(null);
                  setLng(null);
                }}
                className="ml-1 text-ink-soft underline-offset-2 hover:underline"
              >
                clear
              </button>
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] text-ink-soft">
              Pick a search result to show it on the map. You can still add the stop without one.
            </p>
          )}
        </div>

        {!stop ? (
          <div>
            <Label htmlFor="stop-position">Where in the route?</Label>
            <select
              id="stop-position"
              value={position}
              onChange={(event) => setPosition(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15"
            >
              <option value={0}>At the very beginning</option>
              {state.stops.map((routeStop, index) => (
                <option key={routeStop.id} value={index + 1}>
                  After {routeStop.name}
                  {index === state.stops.length - 1 ? " (at the end)" : ""}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="stop-arrive">Arrive (optional)</Label>
            <Input
              id="stop-arrive"
              type="datetime-local"
              value={arriveAt}
              onChange={(event) => setArriveAt(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="stop-depart">Leave (optional)</Label>
            <Input
              id="stop-depart"
              type="datetime-local"
              value={departAt}
              onChange={(event) => setDepartAt(event.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="stop-notes">Notes (optional)</Label>
          <Textarea
            id="stop-notes"
            maxLength={300}
            placeholder="Sunset at the ghats, scooter rentals nearby…"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="min-h-16"
          />
        </div>

        <p className="flex items-center gap-1.5 rounded-lg bg-sand/80 px-3 py-2 text-[11px] text-ink-soft">
          <Route className="size-3.5 shrink-0" />
          Adding a stop rewires the journey legs automatically. Set the travel mode
          on the route after saving.
        </p>
      </form>
    </Modal>
  );
}
