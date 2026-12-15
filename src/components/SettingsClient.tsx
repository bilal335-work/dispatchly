"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DispatchCompany } from "@/lib/types";

const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Phoenix",
  "Europe/London",
];

export function SettingsClient({
  initialCompany,
}: {
  initialCompany: DispatchCompany;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialCompany.name);
  const [trade, setTrade] = useState(initialCompany.trade);
  const [phone, setPhone] = useState(initialCompany.phone);
  const [address, setAddress] = useState(initialCompany.address);
  const [timezone, setTimezone] = useState(initialCompany.timezone);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, trade, phone, address, timezone }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not update settings.");
      }
      setSavedMsg("Company profile saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-6">
        <h1 className="text-xl font-bold text-[#161b18]">Company Settings</h1>
        <p className="mt-1 text-xs text-[#525b56]">
          These details appear on your dispatch board and public customer ETA links.
        </p>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Company name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Trade focus
              </label>
              <input
                type="text"
                required
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Dispatch phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Timezone
              </label>
              <select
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

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Shop address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          {error ? (
            <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
              {error}
            </p>
          ) : null}
          {savedMsg ? (
            <p className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              {savedMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="rounded bg-[#161b18] px-4 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#2b332e] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
