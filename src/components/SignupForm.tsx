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
    <div className="w-full max-w-lg border border-[#c6ccd3] bg-[#ffffff] p-6">
      <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
        Workspace Registration
      </p>
      <h1 className="mt-1 text-2xl font-bold text-[#1a222c]">
        Create company account
      </h1>
      <p className="mt-1 text-[13px] text-[#5a6572]">
        Set up a clean dispatch board for your own plumbing, HVAC, or maintenance crew.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
            className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="companyName"
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>
          <div>
            <label
              htmlFor="trade"
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
            >
              Primary trade
            </label>
            <input
              id="trade"
              type="text"
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
            >
              Dispatch phone
            </label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(503) 555-0100"
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>
          <div>
            <label
              htmlFor="timezone"
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
            >
              Timezone
            </label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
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
            className="border border-[#d94f16] border-l-4 bg-[#eef0f3] px-3 py-2 text-[12px] font-medium text-[#b53f0f]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[2px] bg-[#d94f16] px-4 py-2.5 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#b53f0f] disabled:opacity-60"
        >
          {loading ? "Creating workspace..." : "Create company account"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#c6ccd3] pt-4 text-center text-[12px] text-[#5a6572]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#1a222c] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
