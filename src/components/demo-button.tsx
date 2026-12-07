"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

export function DemoButton({
  variant = "primary",
  className,
  label = "Open the live demo",
  showIcon = true,
}: {
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
  label?: string;
  showIcon?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function openDemo() {
    setLoading(true);
    try {
      const result = await api<{ tripId: string }>("/api/demo/start", { method: "POST" });
      router.push(`/trips/${result.tripId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open the demo");
      setLoading(false);
    }
  }

  const styles =
    variant === "primary"
      ? "bg-teal text-white hover:bg-teal-dark shadow-lg shadow-teal/20"
      : variant === "secondary"
        ? "border border-line bg-white text-ink hover:border-ink/20"
        : "text-teal hover:text-teal-dark";

  return (
    <button
      type="button"
      onClick={openDemo}
      disabled={loading}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold transition disabled:opacity-70",
        styles,
        className,
      )}
    >
      {loading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : showIcon ? (
        <Sparkles className="size-4" />
      ) : null}
      {loading ? "Setting up the demo…" : label}
      {!loading ? <ArrowRight className="size-4" /> : null}
    </button>
  );
}
