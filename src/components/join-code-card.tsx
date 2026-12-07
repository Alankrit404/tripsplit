"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Ticket } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { Button, Input } from "@/components/ui";

export function JoinCodeCard() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await api<{ tripId: string }>("/api/trips/join", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      router.push(`/trips/${result.tripId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join the trip");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <div className="relative flex-1">
        <Ticket className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
        <Input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="Trip code"
          maxLength={10}
          required
          className="pl-9 font-mono uppercase tracking-widest"
        />
      </div>
      <Button type="submit" loading={loading} className="shrink-0">
        Join <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
