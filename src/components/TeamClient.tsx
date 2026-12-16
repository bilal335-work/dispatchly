"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, Plus, Smartphone, Truck } from "lucide-react";
import { ActiveToggle } from "@/components/ActiveToggle";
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
    const nextIsActive = !tech.isActive;
    setTechnicians((prev) =>
      prev.map((t) => (t.id === tech.id ? { ...t, isActive: nextIsActive } : t))
    );
    try {
      const res = await fetch(`/api/technicians/${tech.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextIsActive }),
      });
      if (!res.ok) {
        setTechnicians((prev) =>
          prev.map((t) => (t.id === tech.id ? tech : t))
        );
        return;
      }
      const data = (await res.json()) as { technician: DispatchTechnician };
      setTechnicians((prev) =>
        prev.map((t) => (t.id === tech.id ? data.technician : t))
      );
    } catch {
      setTechnicians((prev) =>
        prev.map((t) => (t.id === tech.id ? tech : t))
      );
    }
  }

  return (
    <div className="grid gap-4 text-[13px] lg:grid-cols-12">
      <section className="border border-[#c6ccd3] bg-[#ffffff] lg:col-span-8">
        <div className="border-b border-[#c6ccd3] bg-[#eef0f3] px-4 py-3">
          <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
            Crew Roster · {technicians.filter((t) => t.isActive).length} active lanes
          </p>
          <h1 className="text-[18px] font-bold text-[#1a222c]">
            Field Technicians
          </h1>
          <p className="mt-0.5 max-w-[65ch] text-[12px] text-[#5a6572]">
            Active technicians appear as lanes on the dispatch board and in the
            technician mobile route switcher.
          </p>
        </div>

        <div className="divide-y divide-[#c6ccd3]">
          {technicians.length === 0 ? (
            <div className="p-6">
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                No Technicians
              </p>
              <p className="mt-1 text-[14px] font-bold text-[#1a222c]">
                No technicians yet.
              </p>
              <p className="mt-1 max-w-[65ch] text-[13px] text-[#5a6572]">
                Add the first technician with the add technician form. Active
                technicians become board lanes.
              </p>
            </div>
          ) : (
            technicians.map((tech) => (
            <div
              key={tech.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#eef0f3]/60"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[14px] font-bold text-[#1a222c]">
                    {tech.name}
                  </h2>
                  {tech.vanNumber ? (
                    <span className="font-mono-num inline-flex items-center gap-1 border border-[#c6ccd3] bg-[#eef0f3] px-2 py-0.5 text-[11px] font-semibold text-[#1a222c]">
                      <Truck className="h-3 w-3" />
                      {tech.vanNumber}
                    </span>
                  ) : null}
                  {!tech.isActive ? (
                    <span className="font-mono-num border border-[#c6ccd3] bg-[#eef0f3] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#5a6572]">
                      Inactive
                    </span>
                  ) : null}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[#5a6572]">
                  <span>{tech.specialty}</span>
                  {tech.phone ? (
                    <span className="font-mono-num flex items-center gap-1">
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
                    className="inline-flex items-center gap-1 rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-2.5 py-1.5 text-[12px] font-semibold text-[#1a222c] hover:border-[#1a222c] hover:bg-[#eef0f3]"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Route view
                  </Link>
                ) : null}
                <ActiveToggle
                  checked={tech.isActive}
                  onToggle={() => handleToggleActive(tech)}
                  ariaLabel={`Lane active for ${tech.name}`}
                />
              </div>
            </div>
          ))
          )}
        </div>
      </section>

      <aside className="lg:col-span-4">
        <form
          onSubmit={handleCreate}
          className="space-y-3 border border-[#c6ccd3] bg-[#ffffff] p-5"
        >
          <div className="flex items-center gap-2 border-b border-[#c6ccd3] pb-3">
            <Plus className="h-4 w-4 text-[#d94f16]" />
            <h2 className="font-mono-num text-[12px] font-bold uppercase tracking-wider text-[#1a222c]">
              Add technician
            </h2>
          </div>

          <div>
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Full name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Darius Grant"
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-1.5 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          <div>
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Specialty
            </label>
            <input
              type="text"
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-1.5 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Van number
              </label>
              <input
                type="text"
                value={vanNumber}
                onChange={(e) => setVanNumber(e.target.value)}
                placeholder="Van 18"
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-1.5 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
              />
            </div>
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Mobile phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(503) 555-0142"
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-1.5 text-[13px] text-[#1a222c] outline-none focus:border-[#1a222c]"
              />
            </div>
          </div>

          {error ? (
            <p className="border border-[#d94f16] border-l-4 bg-[#eef0f3] px-3 py-2 text-[12px] text-[#b53f0f]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-[2px] bg-[#d94f16] px-4 py-2 text-[13px] font-semibold text-[#ffffff] hover:bg-[#b53f0f] disabled:opacity-60"
          >
            {saving ? "Adding..." : "Add technician"}
          </button>
        </form>
      </aside>
    </div>
  );
}
