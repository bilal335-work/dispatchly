"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { localDateTimeToUtc } from "@/lib/format";
import type {
  ConflictItem,
  DispatchCustomer,
  DispatchTechnician,
} from "@/lib/types";
import { ConflictAlert } from "@/components/ConflictAlert";

export function NewJobModal({
  open,
  defaultDateStr,
  timezone,
  customers,
  technicians,
  onClose,
  onCreated,
}: {
  open: boolean;
  defaultDateStr: string;
  timezone: string;
  customers: DispatchCustomer[];
  technicians: DispatchTechnician[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const activeTechs = technicians.filter((t) => t.isActive);

  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [technicianId, setTechnicianId] = useState("");
  const [title, setTitle] = useState("");
  const [tradeType, setTradeType] = useState("Plumbing");
  const [priority, setPriority] = useState<"NORMAL" | "URGENT">("NORMAL");
  const [serviceAddress, setServiceAddress] = useState(
    customers[0]?.serviceAddress ?? ""
  );
  const [dateStr, setDateStr] = useState(defaultDateStr);
  const [startTime, setStartTime] = useState("13:00");
  const [endTime, setEndTime] = useState("14:30");
  const [summary, setSummary] = useState("");
  const [initialNote, setInitialNote] = useState("");
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [acknowledgeConflicts, setAcknowledgeConflicts] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDateStr(defaultDateStr);
    if (!customerId && customers[0]) {
      setCustomerId(customers[0].id);
      setServiceAddress(customers[0].serviceAddress);
    }
  }, [open, defaultDateStr, customers, customerId]);

  useEffect(() => {
    if (!open || !technicianId || !dateStr || !startTime || !endTime) {
      setConflicts([]);
      setAcknowledgeConflicts(false);
      return;
    }

    let cancelled = false;
    async function runCheck() {
      try {
        const startUtc = localDateTimeToUtc(dateStr, startTime, timezone);
        const endUtc = localDateTimeToUtc(dateStr, endTime, timezone);
        if (endUtc <= startUtc) {
          if (!cancelled) setConflicts([]);
          return;
        }
        const res = await fetch("/api/jobs/check-conflicts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            technicianId,
            scheduledStartAt: startUtc.toISOString(),
            scheduledEndAt: endUtc.toISOString(),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { conflicts: ConflictItem[] };
        if (!cancelled) {
          setConflicts(data.conflicts);
          setAcknowledgeConflicts(false);
        }
      } catch {
        // Ignore transient check errors; server validates on submit too.
      }
    }
    void runCheck();
    return () => {
      cancelled = true;
    };
  }, [open, technicianId, dateStr, startTime, endTime, timezone]);

  if (!open) return null;

  function handleCustomerChange(nextId: string) {
    setCustomerId(nextId);
    const found = customers.find((c) => c.id === nextId);
    if (found) {
      setServiceAddress(found.serviceAddress);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const startUtc = localDateTimeToUtc(dateStr, startTime, timezone);
      const endUtc = localDateTimeToUtc(dateStr, endTime, timezone);
      if (endUtc <= startUtc) {
        throw new Error("End time must be after start time.");
      }

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          technicianId: technicianId || null,
          title,
          tradeType,
          priority,
          serviceAddress,
          summary,
          scheduledStartAt: startUtc.toISOString(),
          scheduledEndAt: endUtc.toISOString(),
          initialNote: initialNote.trim() || undefined,
          acknowledgeConflicts,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        conflicts?: ConflictItem[];
      };

      if (res.status === 409 && data.conflicts) {
        setConflicts(data.conflicts);
        setError(data.error || "Technician has an overlapping job.");
        setSubmitting(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Could not create job.");
      }

      setTitle("");
      setSummary("");
      setInitialNote("");
      setTechnicianId("");
      setConflicts([]);
      setAcknowledgeConflicts(false);
      await onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create job.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New dispatch job"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-md border border-[#d4d9d2] bg-[#ffffff] shadow-lg">
        <div className="flex items-center justify-between border-b border-[#d4d9d2] bg-[#eaede9] px-5 py-3.5">
          <h2 className="text-base font-bold text-[#161b18]">Create dispatch job</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#525b56] hover:bg-[#d4d9d2]/60 hover:text-[#161b18]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {customers.length === 0 ? (
            <p className="rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              Add at least one customer on the Customers page before creating a job.
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Customer
              </label>
              <select
                required
                value={customerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Assign technician
              </label>
              <select
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              >
                <option value="">Unassigned (queue)</option>
                {activeTechs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.vanNumber || t.specialty})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
              Job title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Replace failing sump pump float switch"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Trade
              </label>
              <select
                value={tradeType}
                onChange={(e) => setTradeType(e.target.value)}
                className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              >
                <option value="Plumbing">Plumbing</option>
                <option value="HVAC">HVAC</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as "NORMAL" | "URGENT")
                }
                className="mt-1 w-full rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              >
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Date
              </label>
              <input
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="font-mono-num mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Scheduled start
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="font-mono-num mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                Scheduled end
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="font-mono-num mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
              />
            </div>
          </div>

          <ConflictAlert
            conflicts={conflicts}
            timezone={timezone}
            acknowledged={acknowledgeConflicts}
            onAcknowledgeChange={setAcknowledgeConflicts}
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
              Service address
            </label>
            <input
              type="text"
              required
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
              Scope / symptoms
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What the customer reported on the call"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]">
              Initial dispatch note (internal)
            </label>
            <input
              type="text"
              value={initialNote}
              onChange={(e) => setInitialNote(e.target.value)}
              placeholder="Optional note for the technician"
              className="mt-1 w-full rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
            />
          </div>

          {error ? (
            <p
              className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-[#d4d9d2] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#d4d9d2] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#161b18] hover:bg-[#eaede9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                customers.length === 0 ||
                (conflicts.length > 0 && !acknowledgeConflicts)
              }
              className="rounded bg-[#c24914] px-4 py-2 text-sm font-semibold text-[#ffffff] transition hover:bg-[#9f390d] disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
