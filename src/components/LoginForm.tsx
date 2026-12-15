"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DemoLoginButton } from "@/components/DemoLoginButton";

export function LoginForm({
  demoEmail,
  demoPassword,
}: {
  demoEmail: string;
  demoPassword: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Sign in failed.");
      }
      router.push("/board");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-md border border-[#d4d9d2] bg-[#ffffff] p-6">
      <h1 className="text-2xl font-bold text-[#161b18]">Sign in to Dispatchly</h1>
      <p className="mt-1 text-sm text-[#525b56]">
        Open your company&apos;s dispatch board or try the seeded fictional demo shop.
      </p>

      <div className="mt-5 rounded border border-[#d4d9d2] bg-[#eaede9]/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9f390d]">
          Fictional Demo Company
        </p>
        <p className="mt-1 text-sm font-medium text-[#161b18]">
          Alder Creek Plumbing &amp; HVAC
        </p>
        <p className="font-mono-num mt-1 text-xs text-[#525b56]">
          {demoEmail} / {demoPassword}
        </p>
        <div className="mt-3">
          <DemoLoginButton
            label="One-click demo login"
            className="w-full rounded border border-[#c24914] bg-[#c24914] px-4 py-2 text-sm font-semibold text-[#ffffff] transition hover:bg-[#9f390d] disabled:opacity-60"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
          >
            Owner email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourcompany.com"
            className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm text-[#161b18] outline-none focus:border-[#161b18]"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm text-[#161b18] outline-none focus:border-[#161b18]"
          />
        </div>

        {error ? (
          <p
            className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-[#161b18] px-4 py-2.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#2b332e] disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[#525b56]">
        Need a new company workspace?{" "}
        <Link href="/signup" className="font-semibold text-[#c24914] hover:underline">
          Create company account
        </Link>
      </p>
    </div>
  );
}
