"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, Plus, Smartphone, Truck } from "lucide-react";
import type { DispatchTechnician } from "@/lib/types";

export function TeamClient({
  initialTechnicians,
}: {
  initialTechnicians: DispatchTechnician[];
}) {
  const [technicians, setTechnicians] =
    useState<DispatchTechnician[]>(initialTechnicians);
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("Plumbing & Service");
  const [phone, setPhone] = useState("");
  const [vanNumber, setVanNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/technicians", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, specialty, phone, vanNumber }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        technician?: DispatchTechnician;
        error?: string;
      };
      if (!res.ok || !data.technician) {
        throw new Error(data.error || "Could not add technician.");
      }
      setTechnicians((prev) => [...prev, data.technician!]);
      setName("");
      setPhone("");
      setVanNumber("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add technician.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(tech: DispatchTechnician) {
    const res = await fetch(`/api/technicians/${tech.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !tech.isActive }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { technician: DispatchTechnician };
    setTechnicians((prev) =>
      prev.map((t) => (t.id === tech.id ? data.technician : t))
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="space-y-4 lg:col-span-8">
        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
          <h1 className="text-xl font-bold text-[#161b18]">Field Technicians</h1>
          <p className="text-xs text-[#525b56]">
            Active technicians appear as lanes on the dispatch board and in the
            technician mobile route switcher.
          </p>
        </div>

        <div className="divide-y divide-[#d4d9d2] rounded-md border border-[#d4d9d2] bg-[#ffffff]">
          {technicians.map((tech) => (
            <div
              key={tech.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#161b18]">
                    {tech.name}
                  </h2>
                  {tech.vanNumber ? (
                    <span className="font-mono-num inline-flex items-center gap-1 rounded border border-[#d4d9d2] bg-[#f4f5f3] px-2 py-0.5 text-xs font-medium text-[#161b18]">
                      <Truck className="h-3 w-3" />
                      {tech.vanNumber}
                    </span>
                  ) : null}
                  {!tech.isActive ? (
                    <span className="rounded border border-stone-300 bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-600">
                      Inactive
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#525b56]">
                  <span>{tech.specialty}</span>
                  {tech.phone ? (
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {tech.phone}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {tech.isActive ? (
                  <Link
                    href={`/tech?techId=${tech.id}`}
                    className="inline-flex items-center gap-1 rounded border border-[#d4d9d2] bg-[#ffffff] px-2.5 py-1.5 text-xs font-semibold text-[#161b18] hover:bg-[#eaede9]"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Route view
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => handleToggleActive(tech)}
                  className="rounded border border-[#d4d9d2] px-2.5 py-1.5 text-xs font-medium text-[#525b56] hover:bg-[#eaede9] hover:text-[#161b18]"
                >
                  {tech.isActive ? "Deactivate" : "Reactivate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="lg:col-span-4">
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-md border border-[#d4d9d2] bg-[#ffffff] p-5"
        >
          <div className="flex items-center gap-2 border-b border-[#eaede9] pb-3">
            <Plus className="h-4 w-4 text-[#c24914]" />
            <h2 className="text-sm font-bold text-[#161b18]">Add technician</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Full name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Darius Grant"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[#525b56]">
              Specialty
            </label>
            <input
              type="text"
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Van number
              </label>
              <input
                type="text"
                value={vanNumber}
                onChange={(e) => setVanNumber(e.target.value)}
                placeholder="Van 18"
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#525b56]">
                Mobile phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(503) 555-0142"
                className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-1.5 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
          </div>

          {error ? (
            <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded bg-[#c24914] px-4 py-2 text-sm font-semibold text-[#ffffff] hover:bg-[#9f390d] disabled:opacity-60"
          >
            {saving ? "Adding..." : "Add technician"}
          </button>
        </form>
      </aside>
    </div>
  );
}
