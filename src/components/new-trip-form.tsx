"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Route } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { Button, Card, Input, Label, Select } from "@/components/ui";

const CURRENCIES = [
  { value: "INR", label: "₹ Indian Rupee (INR)" },
  { value: "USD", label: "$ US Dollar (USD)" },
  { value: "EUR", label: "€ Euro (EUR)" },
  { value: "GBP", label: "£ British Pound (GBP)" },
  { value: "AED", label: "د.إ UAE Dirham (AED)" },
  { value: "SGD", label: "S$ Singapore Dollar (SGD)" },
];

function defaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 4);
  const fmt = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  return { start: fmt(start), end: fmt(end) };
}

export function NewTripForm() {
  const router = useRouter();
  const { start, end } = defaultDates();
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState(start);
  const [endDate, setEndDate] = useState(end);
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(false);

  const valid = name.trim() && origin.trim() && destination.trim() && endDate >= startDate;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (endDate < startDate) {
      toast.error("The end date must be on or after the start date");
      return;
    }
    setLoading(true);
    try {
      const result = await api<{ tripId: string }>("/api/trips", {
        method: "POST",
        body: JSON.stringify({ name, origin, destination, startDate, endDate, currency }),
      });
      toast.success("Trip created — now invite the group");
      router.push(`/trips/${result.tripId}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the trip");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
      <Card className="p-5 sm:p-7">
        <div className="space-y-5">
          <div>
            <Label htmlFor="trip-name">Trip name</Label>
            <Input
              id="trip-name"
              required
              maxLength={80}
              placeholder="Rajasthan Roadtrip"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="origin">Starting point</Label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-teal" />
                <Input
                  id="origin"
                  required
                  maxLength={80}
                  placeholder="Delhi"
                  className="pl-9"
                  value={origin}
                  onChange={(event) => setOrigin(event.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="destination">Final stop</Label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-coral" />
                <Input
                  id="destination"
                  required
                  maxLength={80}
                  placeholder="Udaipur"
                  className="pl-9"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label>Trip dates</Label>
              <span className="mb-1.5 inline-flex items-center gap-1 text-[11px] text-ink-soft">
                <CalendarDays className="size-3" /> You can add stops later
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                type="date"
                required
                aria-label="Start date"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  if (event.target.value > endDate) setEndDate(event.target.value);
                }}
              />
              <Input
                type="date"
                required
                aria-label="End date"
                min={startDate}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="currency">Currency</Label>
            <Select
              id="currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
            >
              {CURRENCIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <p className="mt-1.5 text-xs text-ink-soft">
              Amounts are stored in the smallest unit, so totals always add up exactly.
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
            <Button type="submit" size="lg" loading={loading} disabled={!valid} className="flex-1">
              Create trip <ArrowRight className="size-4" />
            </Button>
            <Link
              href="/dashboard"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-ink-soft transition hover:bg-ink/5 hover:text-ink"
            >
              Cancel
            </Link>
          </div>
        </div>
      </Card>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          Route preview
        </p>
        <div className="mt-5">
          <div className="flex items-start gap-3">
            <span className="mt-1 grid size-3 shrink-0 place-items-center rounded-full bg-teal">
              <span className="size-1 rounded-full bg-white" />
            </span>
            <div>
              <p className="text-sm font-semibold">{origin || "Starting point"}</p>
              <p className="text-xs text-ink-soft">Day 1 · depart</p>
            </div>
          </div>
          <div className="ml-[5px] my-2 h-10 border-l-2 border-dashed border-teal/25" />
          <div className="flex items-start gap-3">
            <span className="mt-1 grid size-3 shrink-0 place-items-center rounded-full border-2 border-coral bg-white">
              <span className="size-1 rounded-full bg-coral" />
            </span>
            <div>
              <p className="text-sm font-semibold">{destination || "Final stop"}</p>
              <p className="text-xs text-ink-soft">Last day · return</p>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-teal-soft/60 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-dark">
            <Route className="size-4" /> Add stops after creating
          </div>
          <p className="mt-1 text-xs leading-relaxed text-teal-dark/80">
            Jaipur, Ajmer, Pushkar — insert any number of stops between the two ends,
            reorder them, and set a different travel mode for every leg.
          </p>
        </div>

        <div className="mt-4 rounded-xl border border-line p-4">
          <p className="text-xs font-semibold">What happens next</p>
          <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-soft">
            <li>1. You are the admin. Share the 7-character trip code.</li>
            <li>2. Everyone joins from their phone — accounts are optional.</li>
            <li>3. Log expenses as you go. The ledger handles late joiners.</li>
          </ol>
        </div>
      </div>
    </form>
  );
}

export function NewTripBack() {
  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
    >
      <ArrowLeft className="size-4" /> Dashboard
    </Link>
  );
}
