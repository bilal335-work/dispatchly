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
      <div className="border border-[#c6ccd3] bg-[#ffffff]">
        <div className="border-b border-[#c6ccd3] bg-[#eef0f3] px-5 py-3.5">
          <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
            Workspace Profile
          </p>
          <h1 className="text-[18px] font-bold text-[#1a222c]">
            Company Settings
          </h1>
          <p className="mt-0.5 max-w-[65ch] text-[12px] text-[#5a6572]">
            These details appear on your dispatch board and public customer ETA links.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Company name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
              />
            </div>
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Trade focus
              </label>
              <input
                type="text"
                required
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Dispatch phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
              />
            </div>
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Timezone
              </label>
              <select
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

          <div>
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Shop address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          {error ? (
            <p className="border border-[#d94f16] border-l-4 bg-[#eef0f3] px-3 py-2 text-[12px] text-[#b53f0f]">
              {error}
            </p>
          ) : null}
          {savedMsg ? (
            <p className="border border-[#1e7a4f] border-l-4 bg-[#eef0f3] px-3 py-2 text-[12px] font-medium text-[#1e7a4f]">
              {savedMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="rounded-[2px] bg-[#d94f16] px-4 py-2 text-[13px] font-semibold text-[#ffffff] hover:bg-[#b53f0f] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
