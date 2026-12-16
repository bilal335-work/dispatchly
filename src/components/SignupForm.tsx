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
    <div className="w-full max-w-lg border border-[#b4c5d4] bg-[#f7fafc] p-6">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
        Workspace Registration
      </p>
      <h1 className="font-cond mt-1 text-[36px] font-bold uppercase leading-none tracking-wide text-[#0d2138]">
        Create company account
      </h1>
      <p className="mt-1 text-[13px] text-[#4d6379]">
        Set up a clean dispatch board for your own plumbing, HVAC, or maintenance crew.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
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
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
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
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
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
            className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="companyName"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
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
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>
          <div>
            <label
              htmlFor="trade"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
            >
              Primary trade
            </label>
            <input
              id="trade"
              type="text"
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
            >
              Dispatch phone
            </label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(503) 555-0100"
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>
          <div>
            <label
              htmlFor="timezone"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
            >
              Timezone
            </label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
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
            className="border border-[#d9480f] bg-[#e2eaf1] px-3 py-2 text-[12px] font-medium text-[#b93c0b]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[2px] bg-[#d9480f] px-4 py-2.5 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#b93c0b] disabled:opacity-60"
        >
          {loading ? "Creating workspace..." : "Create company account"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#b4c5d4] pt-4 text-center text-[12px] text-[#4d6379]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#0d2138] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
