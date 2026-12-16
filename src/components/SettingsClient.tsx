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
    <div className="mx-auto max-w-2xl text-[13px]">
      <div className="border border-[#b4c5d4] bg-[#f7fafc]">
        <div className="border-b border-[#b4c5d4] bg-[#e2eaf1] px-5 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
            Workspace Profile
          </p>
          <h1 className="font-cond text-[34px] font-bold uppercase leading-none tracking-wide text-[#0d2138]">
            Company Settings
          </h1>
          <p className="mt-0.5 max-w-[65ch] text-[12px] text-[#4d6379]">
            These details appear on your dispatch board and public customer ETA links.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Company name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Trade focus
              </label>
              <input
                type="text"
                required
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Dispatch phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Timezone
              </label>
              <select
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

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Shop address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[13px] text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          {error ? (
            <p className="border border-[#d9480f] bg-[#e2eaf1] px-3 py-2 text-[12px] text-[#b93c0b]">
              {error}
            </p>
          ) : null}
          {savedMsg ? (
            <p className="border border-[#14704a] bg-[#e2eaf1] px-3 py-2 text-[12px] font-medium text-[#14704a]">
              {savedMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="rounded-[2px] bg-[#d9480f] px-4 py-2 text-[13px] font-semibold text-[#ffffff] hover:bg-[#b93c0b] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
