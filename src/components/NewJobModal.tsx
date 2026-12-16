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
  const [timeError, setTimeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDateStr(defaultDateStr);
    setTimeError(null);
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

  const noCustomers = customers.length === 0;
  const unacknowledgedConflicts =
    conflicts.length > 0 && !acknowledgeConflicts;
  const submitDisabledHint = noCustomers
    ? "Add a customer first, then create the job."
    : unacknowledgedConflicts
      ? "Tick the overlap acknowledgement above to create this job."
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setTimeError(null);

    const startUtc = localDateTimeToUtc(dateStr, startTime, timezone);
    const endUtc = localDateTimeToUtc(dateStr, endTime, timezone);
    if (endUtc <= startUtc) {
      setTimeError("End time must be after start time.");
      return;
    }

    setSubmitting(true);

    try {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081a30]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New dispatch job"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-none border border-[#7f9ab0] bg-[#f7fafc] shadow-lg">
        <div className="flex items-center justify-between border-b border-[#1c3858] bg-[#081a30] px-5 py-3.5 text-[#edf3f8]">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#9db4ca]">
              Dispatch intake
            </p>
            <h2 className="font-cond text-[26px] font-bold uppercase leading-none tracking-wide text-[#edf3f8]">Create dispatch job</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] border border-[#1c3858] p-1 text-[#9db4ca] hover:border-[#7f9ab0] hover:text-[#edf3f8]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {customers.length === 0 ? (
            <p className="border border-[#b4c5d4] bg-[#e2eaf1] p-3 text-xs text-[#0d2138]">
              Add at least one customer on the Customers page before creating a job.
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Customer
              </label>
              <select
                required
                value={customerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Assign technician
              </label>
              <select
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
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
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Job title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Replace failing sump pump float switch"
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          <div className="space-y-2">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                  Trade
                </label>
                <select
                  value={tradeType}
                  onChange={(e) => setTradeType(e.target.value)}
                  className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
                >
                  <option value="Plumbing">Plumbing</option>
                  <option value="HVAC">HVAC</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "NORMAL" | "URGENT")
                  }
                  className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="new-job-date"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
                >
                  Date
                </label>
                <input
                  id="new-job-date"
                  type="date"
                  required
                  value={dateStr}
                  onChange={(e) => {
                    setDateStr(e.target.value);
                    setTimeError(null);
                  }}
                  className="font-mono-num mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-job-start-time"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
                >
                  Scheduled start
                </label>
                <input
                  id="new-job-start-time"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setTimeError(null);
                  }}
                  aria-invalid={timeError ? true : undefined}
                  aria-describedby={timeError ? "new-job-time-error" : undefined}
                  className={`font-mono-num mt-1 w-full rounded-[2px] border px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138] ${
                    timeError ? "border-[#d9480f]" : "border-[#b4c5d4]"
                  }`}
                />
              </div>
              <div>
                <label
                  htmlFor="new-job-end-time"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
                >
                  Scheduled end
                </label>
                <input
                  id="new-job-end-time"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    setTimeError(null);
                  }}
                  aria-invalid={timeError ? true : undefined}
                  aria-describedby={timeError ? "new-job-time-error" : undefined}
                  className={`font-mono-num mt-1 w-full rounded-[2px] border px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138] ${
                    timeError ? "border-[#d9480f]" : "border-[#b4c5d4]"
                  }`}
                />
              </div>
            </div>

            {timeError ? (
              <p
                id="new-job-time-error"
                role="alert"
                className="text-xs font-medium text-[#b93c0b]"
              >
                {timeError}
              </p>
            ) : null}
          </div>

          <ConflictAlert
            conflicts={conflicts}
            timezone={timezone}
            acknowledged={acknowledgeConflicts}
            onAcknowledgeChange={setAcknowledgeConflicts}
          />

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Service address
            </label>
            <input
              type="text"
              required
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Scope / symptoms
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What the customer reported on the call"
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Initial dispatch note (internal)
            </label>
            <input
              type="text"
              value={initialNote}
              onChange={(e) => setInitialNote(e.target.value)}
              placeholder="Optional note for the technician"
              className="mt-1 w-full rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-sm text-[#0d2138] outline-none focus:border-[#0d2138]"
            />
          </div>

          {error ? (
            <p
              className="border border-[#d9480f] bg-[#e2eaf1] px-3 py-2 text-xs font-medium text-[#b93c0b]"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#b4c5d4] pt-4">
            <div className="min-w-0 flex-1">
              {submitDisabledHint ? (
                <p
                  id="new-job-submit-hint"
                  className="text-xs text-[#4d6379]"
                >
                  {submitDisabledHint}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-4 py-2 text-sm font-medium text-[#0d2138] hover:bg-[#e2eaf1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || noCustomers || unacknowledgedConflicts}
                aria-describedby={
                  submitDisabledHint ? "new-job-submit-hint" : undefined
                }
                className="rounded-[2px] bg-[#d9480f] px-4 py-2 text-sm font-semibold text-[#ffffff] transition hover:bg-[#b93c0b] disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create job"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
