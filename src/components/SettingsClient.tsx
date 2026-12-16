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
      <div className="bg-[#fbfcfd]">
        <div className="border-b border-[#d7dfe6] px-5 py-3.5">
          <p className="text-[12px] font-medium text-[#55687a]">
            Settings
          </p>
          <h1 className="text-[24px] font-semibold leading-none text-[#182a3d]">
            Company settings
          </h1>
          <p className="mt-0.5 max-w-[65ch] text-[12px] text-[#55687a]">
            These details appear on your dispatch board and public customer ETA links.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-medium text-[#55687a]">
                Company name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#55687a]">
                Trade focus
              </label>
              <input
                type="text"
                required
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-medium text-[#55687a]">
                Dispatch phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#55687a]">
                Timezone
              </label>
              <select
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

          <div>
            <label className="block text-[12px] font-medium text-[#55687a]">
              Shop address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#d7dfe6] px-3 py-2 text-[13px] text-[#182a3d] outline-none focus:border-[#182a3d]"
            />
          </div>

          {error ? (
            <p className="bg-[#e6ebef] px-3 py-2.5 text-[12px] text-[#9a3412]">
              {error}
            </p>
          ) : null}
          {savedMsg ? (
            <p className="bg-[#e6ebef] px-3 py-2.5 text-[12px] font-medium text-[#2f7a52]">
              {savedMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#182a3d] px-4 py-2 text-[13px] font-semibold text-[#ffffff] hover:bg-[#22394f] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
