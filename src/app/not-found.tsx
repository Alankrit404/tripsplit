import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-sand">
      <header className="border-b border-line/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Logo />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-teal-soft text-teal">
          <Compass className="size-7" />
        </span>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
          404 · off the route
        </p>
        <h1 className="mt-1 font-display text-3xl">This page took a detour.</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">
          The link may be stale, or the trip was removed. Your own trips are waiting on
          the dashboard.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal px-4 text-sm font-semibold text-white transition hover:bg-teal-dark"
          >
            <ArrowLeft className="size-4" /> Back to your trips
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition hover:border-ink/20"
          >
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}
