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
    <div className="w-full max-w-md border border-[#b4c5d4] bg-[#f7fafc] p-6">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
        Dispatcher Access
      </p>
      <h1 className="font-cond mt-1 text-[36px] font-bold uppercase leading-none tracking-wide text-[#0d2138]">
        Sign in to Dispatchly
      </h1>
      <p className="mt-1 text-[13px] text-[#4d6379]">
        Open your company&apos;s dispatch board or try the seeded fictional demo shop.
      </p>

      <div className="mt-5 border border-[#b4c5d4] bg-[#e2eaf1] p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#d9480f]">
          Fictional Demo Company
        </p>
        <p className="mt-1 text-[14px] font-semibold text-[#0d2138]">
          Alder Creek Plumbing &amp; HVAC
        </p>
        <p className="font-mono-num mt-1 text-[12px] text-[#4d6379]">
          {demoEmail} / {demoPassword}
        </p>
        <div className="mt-3">
          <DemoLoginButton
            label="One-click demo login"
            className="w-full rounded-[2px] border border-[#d9480f] bg-[#d9480f] px-4 py-2 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#b93c0b] disabled:opacity-60"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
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
            className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
          />
        </div>

        {error ? (
          <p
            className="border border-[#d9480f] bg-[#e2eaf1] px-3 py-2 text-[12px] font-medium text-[#b93c0b]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[2px] bg-[#081a30] px-4 py-2.5 text-[13px] font-semibold text-[#edf3f8] transition hover:bg-[#0d2748] disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#b4c5d4] pt-4 text-center text-[12px] text-[#4d6379]">
        Need a new company workspace?{" "}
        <Link href="/signup" className="font-semibold text-[#d9480f] hover:underline">
          Create company account
        </Link>
      </p>
    </div>
  );
}
