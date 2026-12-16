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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161d25]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New dispatch job"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-none border border-[#aeb6c0] bg-[#ffffff] shadow-lg">
        <div className="flex items-center justify-between border-b border-[#2a3441] bg-[#161d25] px-5 py-3.5 text-[#eef1f4]">
          <div>
            <p className="font-mono-num text-[10px] uppercase tracking-wider text-[#93a1af]">
              Dispatch Intake
            </p>
            <h2 className="text-base font-bold text-[#eef1f4]">Create dispatch job</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] border border-[#323e4d] p-1 text-[#93a1af] hover:border-[#aeb6c0] hover:text-[#eef1f4]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {customers.length === 0 ? (
            <p className="border border-[#c6ccd3] border-l-4 border-l-[#d94f16] bg-[#eef0f3] p-3 text-xs text-[#1a222c]">
              Add at least one customer on the Customers page before creating a job.
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Customer
              </label>
              <select
                required
                value={customerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Assign technician
              </label>
              <select
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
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
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Job title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Replace failing sump pump float switch"
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          <div className="space-y-2">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                  Trade
                </label>
                <select
                  value={tradeType}
                  onChange={(e) => setTradeType(e.target.value)}
                  className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
                >
                  <option value="Plumbing">Plumbing</option>
                  <option value="HVAC">HVAC</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
              <div>
                <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "NORMAL" | "URGENT")
                  }
                  className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="new-job-date"
                  className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
                  className="font-mono-num mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-job-start-time"
                  className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
                  className={`font-mono-num mt-1 w-full rounded-[2px] border px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c] ${
                    timeError ? "border-[#d94f16]" : "border-[#c6ccd3]"
                  }`}
                />
              </div>
              <div>
                <label
                  htmlFor="new-job-end-time"
                  className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
                  className={`font-mono-num mt-1 w-full rounded-[2px] border px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c] ${
                    timeError ? "border-[#d94f16]" : "border-[#c6ccd3]"
                  }`}
                />
              </div>
            </div>

            {timeError ? (
              <p
                id="new-job-time-error"
                role="alert"
                className="text-xs font-medium text-[#b53f0f]"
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
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Service address
            </label>
            <input
              type="text"
              required
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          <div>
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Scope / symptoms
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What the customer reported on the call"
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          <div>
            <label className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Initial dispatch note (internal)
            </label>
            <input
              type="text"
              value={initialNote}
              onChange={(e) => setInitialNote(e.target.value)}
              placeholder="Optional note for the technician"
              className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
            />
          </div>

          {error ? (
            <p
              className="border border-[#d94f16] border-l-4 bg-[#eef0f3] px-3 py-2 text-xs font-medium text-[#b53f0f]"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c6ccd3] pt-4">
            <div className="min-w-0 flex-1">
              {submitDisabledHint ? (
                <p
                  id="new-job-submit-hint"
                  className="text-xs text-[#5a6572]"
                >
                  {submitDisabledHint}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#1a222c] hover:bg-[#eef0f3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || noCustomers || unacknowledgedConflicts}
                aria-describedby={
                  submitDisabledHint ? "new-job-submit-hint" : undefined
                }
                className="rounded-[2px] bg-[#d94f16] px-4 py-2 text-sm font-semibold text-[#ffffff] transition hover:bg-[#b53f0f] disabled:opacity-50"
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
