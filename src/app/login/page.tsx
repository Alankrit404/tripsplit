import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Check, Receipt, Wallet } from "lucide-react";
import { Logo } from "@/components/logo";
import { LoginForm } from "@/components/auth-forms";
import { DemoButton } from "@/components/demo-button";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Sign in · TripSplit" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 top-10 size-80 rounded-full bg-teal/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 size-72 rounded-full bg-coral/25 blur-3xl" />
        <Logo className="relative [&_span]:text-white" />
        <div className="relative max-w-md">
          <p className="font-display text-4xl leading-tight">
            The trip was <span className="italic text-coral">great.</span>
            <br />
            The maths shouldn&apos;t be the hard part.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-white/70">
            {[
              { icon: Receipt, text: "Multi-stop routes and every shared expense in one live trip" },
              { icon: Wallet, text: "Fair splits for friends who join late or leave early" },
              { icon: Check, text: "Settled with the fewest possible payments" },
            ].map((item) => (
              <li key={item.text} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-coral">
                  <item.icon className="size-3.5" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/40">
          ₹37,350 tracked across 5 friends and 12 expenses in the demo trip.
        </p>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo className="lg:hidden" />
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="size-4" /> Home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-4xl">Welcome back</h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            Sign in to pick up your trips where you left them.
          </p>
          <div className="mt-8">
            <LoginForm />
          </div>
          <div className="my-7 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            <span className="h-px flex-1 bg-line" /> or skip the form{" "}
            <span className="h-px flex-1 bg-line" />
          </div>
          <DemoButton variant="secondary" label="Explore the demo trip" />
        </div>
        <p className="text-center text-xs text-ink-soft">
          Demo accounts use <span className="font-mono">@demo.tripsplit.app</span>
        </p>
      </main>
    </div>
  );
}
