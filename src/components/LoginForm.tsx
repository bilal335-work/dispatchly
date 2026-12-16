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
    <div className="w-full max-w-md border border-[#c6ccd3] bg-[#ffffff] p-6">
      <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
        Dispatcher Access
      </p>
      <h1 className="mt-1 text-2xl font-bold text-[#1a222c]">
        Sign in to Dispatchly
      </h1>
      <p className="mt-1 text-[13px] text-[#5a6572]">
        Open your company&apos;s dispatch board or try the seeded fictional demo shop.
      </p>

      <div className="mt-5 border border-[#c6ccd3] border-l-4 border-l-[#d94f16] bg-[#eef0f3] p-4">
        <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#d94f16]">
          Fictional Demo Company
        </p>
        <p className="mt-1 text-[14px] font-semibold text-[#1a222c]">
          Alder Creek Plumbing &amp; HVAC
        </p>
        <p className="font-mono-num mt-1 text-[12px] text-[#5a6572]">
          {demoEmail} / {demoPassword}
        </p>
        <div className="mt-3">
          <DemoLoginButton
            label="One-click demo login"
            className="w-full rounded-[2px] border border-[#d94f16] bg-[#d94f16] px-4 py-2 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#b53f0f] disabled:opacity-60"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
            className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
          />
        </div>

        {error ? (
          <p
            className="border border-[#d94f16] border-l-4 bg-[#eef0f3] px-3 py-2 text-[12px] font-medium text-[#b53f0f]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[2px] bg-[#161d25] px-4 py-2.5 text-[13px] font-semibold text-[#eef1f4] transition hover:bg-[#232d39] disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#c6ccd3] pt-4 text-center text-[12px] text-[#5a6572]">
        Need a new company workspace?{" "}
        <Link href="/signup" className="font-semibold text-[#d94f16] hover:underline">
          Create company account
        </Link>
      </p>
    </div>
  );
}
