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
    <div className="w-full max-w-lg bg-[#fbfcfd] p-6">
      <h1 className="mt-1 text-[28px] font-semibold leading-tight text-[#182a3d]">
        Create company account
      </h1>
      <p className="mt-1 text-[13px] text-[#55687a]">
        Set up a clean dispatch board for your own plumbing, HVAC, or maintenance crew.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="block text-[12px] font-medium text-[#55687a]"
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
              className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="block text-[12px] font-medium text-[#55687a]"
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
              className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-[12px] font-medium text-[#55687a]"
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
            className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="companyName"
              className="block text-[12px] font-medium text-[#55687a]"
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
              className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
            />
          </div>
          <div>
            <label
              htmlFor="trade"
              className="block text-[12px] font-medium text-[#55687a]"
            >
              Primary trade
            </label>
            <input
              id="trade"
              type="text"
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="block text-[12px] font-medium text-[#55687a]"
            >
              Dispatch phone
            </label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(503) 555-0100"
              className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
            />
          </div>
          <div>
            <label
              htmlFor="timezone"
              className="block text-[12px] font-medium text-[#55687a]"
            >
              Timezone
            </label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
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
            className="bg-[#e6ebef] px-3 py-2.5 text-[12px] font-medium text-[#9a3412]"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-[#182a3d] px-4 py-2.5 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#22394f] disabled:opacity-60"
        >
          {loading ? "Creating workspace..." : "Create company account"}
        </button>
      </form>

      <p className="mt-5 border-t border-[#d7dfe6] pt-4 text-center text-[12px] text-[#55687a]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#182a3d] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
