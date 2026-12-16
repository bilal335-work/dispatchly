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
    <div className="w-full max-w-md bg-[#fbfcfd] p-6">
      <h1 className="mt-1 text-[28px] font-semibold leading-tight text-[#182a3d]">
        Sign in to Dispatchly
      </h1>
      <p className="mt-1 text-[13px] text-[#55687a]">
        Open your company&apos;s dispatch board or try the seeded fictional demo shop.
      </p>

      <div className="mt-5 bg-[#e6ebef] p-4">
        <p className="text-[12px] font-medium text-[#55687a]">
          Demo company
        </p>
        <p className="mt-1 text-[14px] font-semibold text-[#182a3d]">
          Alder Creek Plumbing &amp; HVAC
        </p>
        <p className="tabular-nums mt-1 text-[12px] text-[#55687a]">
          {demoEmail} / {demoPassword}
        </p>
        <div className="mt-3">
          <DemoLoginButton
            label="Open demo board"
            className="w-full rounded-md bg-[#182a3d] px-4 py-2 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#22394f] disabled:opacity-60"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-[12px] font-medium text-[#55687a]"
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
            className="mt-1 w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-[12px] font-medium text-[#55687a]"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
          />
        </div>

        {error ? (
          <p
            className="bg-[#e6ebef] px-3 py-2.5 text-[12px] font-medium text-[#9a3412]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md border border-[#182a3d] bg-[#fbfcfd] px-4 py-2.5 text-[13px] font-semibold text-[#182a3d] transition hover:bg-[#e6ebef] disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#d7dfe6] pt-4 text-center text-[12px] text-[#55687a]">
        New to Dispatchly?{" "}
        <Link href="/signup" className="font-semibold text-[#182a3d] underline-offset-2 hover:underline">
          Create company account
        </Link>
      </p>
    </div>
  );
}
