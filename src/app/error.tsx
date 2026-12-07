"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw, TriangleAlert } from "lucide-react";
import { Logo } from "@/components/logo";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-sand">
      <header className="border-b border-line/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Logo />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-coral-soft text-coral">
          <TriangleAlert className="size-7" />
        </span>
        <h1 className="mt-5 font-display text-3xl">Something went sideways.</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">
          The page could not load. Your trip data is safe — try again, or head back to
          your dashboard.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
          >
            <RotateCcw className="size-4" /> Try again
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink/20"
          >
            <ArrowLeft className="size-4" /> Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
