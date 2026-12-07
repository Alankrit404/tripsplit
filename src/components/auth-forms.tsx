"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client";
import { Button, Input, Label } from "@/components/ui";

export function LoginForm({ next = "/dashboard" }: { next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      toast.success("Welcome back");
      router.push(next);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign in");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1 top-1 grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-sand-dark"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Sign in <ArrowRight className="size-4" />
      </Button>
      <p className="text-center text-sm text-ink-soft">
        New to TripSplit?{" "}
        <Link href="/signup" className="font-semibold text-teal hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await api("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      toast.success("Account created");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create your account");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <Label htmlFor="name">Full name</Label>
        <Input
          id="name"
          autoComplete="name"
          required
          placeholder="Aman Sharma"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1 top-1 grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-sand-dark"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-ink-soft">Use 8 or more characters.</p>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Create account <ArrowRight className="size-4" />
      </Button>
      <p className="text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-teal hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function JoinForm({
  initialCode = "",
  signedInName,
}: {
  initialCode?: string;
  signedInName?: string;
}) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [name, setName] = useState(signedInName ?? "");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await api<{ tripId: string }>("/api/trips/join", {
        method: "POST",
        body: JSON.stringify({ code, name: signedInName ? undefined : name }),
      });
      toast.success("You're in");
      router.push(`/trips/${result.tripId}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join the trip");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <Label htmlFor="code">Trip code</Label>
        <Input
          id="code"
          required
          placeholder="RAJ7X2"
          maxLength={10}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          className="text-center text-lg font-semibold tracking-[0.3em]"
        />
      </div>
      {!signedInName ? (
        <div>
          <Label htmlFor="join-name">Your name</Label>
          <Input
            id="join-name"
            required
            placeholder="How the group knows you"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <p className="mt-1.5 text-xs text-ink-soft">
            You don&apos;t need an account — we&apos;ll create a guest profile.
          </p>
        </div>
      ) : (
        <p className="rounded-xl bg-sand-dark/60 px-3.5 py-3 text-sm text-ink-soft">
          Joining as <span className="font-semibold text-ink">{signedInName}</span>
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Join the trip <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
