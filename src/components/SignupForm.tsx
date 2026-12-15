"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Phoenix",
  "Europe/London",
];

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [trade, setTrade] = useState("Plumbing & HVAC");
  const [phone, setPhone] = useState("");
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          companyName,
          trade,
          phone,
          timezone,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not create account.");
      }
      router.push("/board");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-lg rounded-md border border-[#d4d9d2] bg-[#ffffff] p-6">
      <h1 className="text-2xl font-bold text-[#161b18]">Create company account</h1>
      <p className="mt-1 text-sm text-[#525b56]">
        Set up a clean dispatch board for your own plumbing, HVAC, or maintenance crew.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
            >
              Your name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Samira Patel"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
            >
              Work email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="samira@westsidehvac.com"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
          >
            Password (8+ characters)
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="companyName"
              className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
            >
              Company name
            </label>
            <input
              id="companyName"
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Westside Heating & Air"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>
          <div>
            <label
              htmlFor="trade"
              className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
            >
              Primary trade
            </label>
            <input
              id="trade"
              type="text"
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
            >
              Dispatch phone
            </label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(503) 555-0100"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>
          <div>
            <label
              htmlFor="timezone"
              className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
            >
              Timezone
            </label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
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
          className="w-full rounded bg-[#c24914] px-4 py-2.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#9f390d] disabled:opacity-60"
        >
          {loading ? "Creating workspace..." : "Create company account"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[#525b56]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#161b18] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
