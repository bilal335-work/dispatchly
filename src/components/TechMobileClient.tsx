"use client";

import { useCallback, useMemo, useState } from "react";
import { Clock, MapPin, Phone, Send, User } from "lucide-react";
import {
  STATUS_LABELS,
  getAllowedNextStatuses,
  type JobStatus,
} from "@/lib/dispatch/state-machine";
import { formatTime, formatTimeRange } from "@/lib/format";
import type {
  DispatchCompany,
  DispatchJob,
  DispatchTechnician,
} from "@/lib/types";
import {
  JobStatusBadge,
  LiveIndicator,
  PriorityBadge,
} from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";

function getBigActionConfig(status: JobStatus): {
  label: string;
  cls: string;
} {
  switch (status) {
    case "EN_ROUTE":
      return {
        label: "Start Route (En route)",
        cls: "bg-amber-600 text-white hover:bg-amber-700",
      };
    case "ON_SITE":
      return {
        label: "Arrived On Site",
        cls: "bg-[#166534] text-white hover:bg-[#14532d]",
      };
    case "COMPLETED":
      return {
        label: "Mark Job Completed",
        cls: "bg-[#161b18] text-white hover:bg-[#2b332e]",
      };
    case "NEEDS_FOLLOW_UP":
      return {
        label: "Needs Follow-up",
        cls: "border border-red-300 bg-red-50 text-red-900 hover:bg-red-100",
      };
    case "SCHEDULED":
      return {
        label: "Return to Scheduled",
        cls: "border border-[#d4d9d2] bg-[#ffffff] text-[#161b18] hover:bg-[#eaede9]",
      };
  }
}

export function TechMobileClient({
  company,
  dateStr,
  initialJobs,
  initialTechnicians,
  initialTechId,
}: {
  company: DispatchCompany;
  dateStr: string;
  initialJobs: DispatchJob[];
  initialTechnicians: DispatchTechnician[];
  initialTechId: string;
}) {
  const activeTechs = useMemo(
    () => initialTechnicians.filter((t) => t.isActive),
    [initialTechnicians]
  );

  const [selectedTechId, setSelectedTechId] = useState<string>(
    initialTechId || activeTechs[0]?.id || ""
  );
  const [jobs, setJobs] = useState<DispatchJob[]>(initialJobs);
  const [showCompleted, setShowCompleted] = useState(false);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const selectedTech = activeTechs.find((t) => t.id === selectedTechId) ?? null;

  const refreshJobs = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        date: dateStr,
        includeOverdue: "true",
      });
      const res = await fetch(`/api/jobs?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { jobs: DispatchJob[] };
      setJobs(data.jobs);
    } catch {
      // Keep current jobs on transient error
    }
  }, [dateStr]);

  const { connectionState, lastUpdatedAt, markUpdatedNow } = useDispatchRealtime({
    streamUrl: "/api/realtime/board",
    eventName: "dispatch",
    onEvent: refreshJobs,
  });

  const techJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (job.technicianId !== selectedTechId) return false;
      if (!showCompleted && job.status === "COMPLETED") return false;
      return true;
    });
  }, [jobs, selectedTechId, showCompleted]);

  async function handleStatusTap(job: DispatchJob, toStatus: JobStatus) {
    setBusyJobId(job.id);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus,
          authorName: selectedTech?.name || "Field Technician",
          authorRole: "TECHNICIAN",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not update job status.");
      }
      await refreshJobs();
      markUpdatedNow();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleAddFieldNote(e: React.FormEvent, jobId: string) {
    e.preventDefault();
    const body = (noteInputs[jobId] ?? "").trim();
    if (!body) return;
    setBusyJobId(jobId);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body,
          authorName: selectedTech?.name || "Field Technician",
          authorRole: "TECHNICIAN",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not save field note.");
      }
      setNoteInputs((prev) => ({ ...prev, [jobId]: "" }));
      await refreshJobs();
      markUpdatedNow();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setBusyJobId(null);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 pb-10">
      <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#c24914]">
              Technician Route View
            </p>
            <h1 className="text-lg font-bold text-[#161b18]">Today&apos;s Stops</h1>
          </div>
          <LiveIndicator
            state={connectionState}
            lastUpdatedLabel={formatTime(lastUpdatedAt, company.timezone)}
          />
        </div>

        <div className="mt-3">
          <label
            htmlFor="tech-select"
            className="block text-xs font-semibold uppercase tracking-wide text-[#525b56]"
          >
            Active technician
          </label>
          <select
            id="tech-select"
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded border border-[#d4d9d2] bg-[#f4f5f3] px-3 py-2 text-base font-semibold text-[#161b18] outline-none focus:border-[#161b18]"
          >
            {activeTechs.map((tech) => (
              <option key={tech.id} value={tech.id}>
                {tech.name} {tech.vanNumber ? `(${tech.vanNumber})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#eaede9] pt-3 text-xs">
          <span className="font-medium text-[#525b56]">
            {techJobs.length} job{techJobs.length === 1 ? "" : "s"} shown
          </span>
          <button
            type="button"
            onClick={() => setShowCompleted((v) => !v)}
            className="rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-1.5 font-semibold text-[#161b18] hover:bg-[#eaede9]"
          >
            {showCompleted ? "Hide completed" : "Show completed"}
          </button>
        </div>
      </section>

      {error ? (
        <div
          className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {techJobs.length === 0 ? (
        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-8 text-center">
          <p className="text-base font-semibold text-[#161b18]">
            No open jobs on this route right now.
          </p>
          <p className="mt-1 text-sm text-[#525b56]">
            New assignments from the dispatcher board appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {techJobs.map((job) => {
            const allowed = getAllowedNextStatuses(job.status);
            const primaryNext =
              allowed.find(
                (s) =>
                  s === "EN_ROUTE" || s === "ON_SITE" || s === "COMPLETED"
              ) ?? allowed[0];
            const secondaryNext = allowed.filter((s) => s !== primaryNext);
            const isBusy = busyJobId === job.id;

            return (
              <article
                key={job.id}
                className={`rounded-md border bg-[#ffffff] p-4 ${
                  job.priority === "URGENT"
                    ? "border-l-4 border-[#d4d9d2] border-l-[#c24914]"
                    : "border-[#d4d9d2]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-sm font-bold text-[#525b56]">
                      {job.jobNumber}
                    </span>
                    <PriorityBadge priority={job.priority} />
                  </div>
                  <JobStatusBadge status={job.status} />
                </div>

                <h2 className="mt-2 text-lg font-bold leading-snug text-[#161b18]">
                  {job.title}
                </h2>

                <div className="mt-2 space-y-1.5 text-sm text-[#525b56]">
                  <p className="flex items-center gap-2 font-medium text-[#161b18]">
                    <User className="h-4 w-4 shrink-0 text-[#525b56]" />
                    <span>
                      {job.customer.name}
                      {job.customer.contactName &&
                      job.customer.contactName !== job.customer.name
                        ? ` - ${job.customer.contactName}`
                        : ""}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{job.serviceAddress}</span>
                  </p>
                  <p className="font-mono-num flex items-center gap-2 text-xs font-medium">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>
                      {formatTimeRange(
                        job.scheduledStartAt,
                        job.scheduledEndAt,
                        company.timezone
                      )}
                    </span>
                  </p>
                </div>

                {job.customer.accessNotes ? (
                  <div className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                    <span className="font-bold">Access note:</span>{" "}
                    {job.customer.accessNotes}
                  </div>
                ) : null}

                {job.summary ? (
                  <p className="mt-2.5 text-sm text-[#525b56]">{job.summary}</p>
                ) : null}

                {job.customer.phone ? (
                  <a
                    href={`tel:${job.customer.phone}`}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded border border-[#d4d9d2] bg-[#f4f5f3] px-4 py-2 text-sm font-semibold text-[#161b18] active:bg-[#eaede9]"
                  >
                    <Phone className="h-4 w-4" />
                    Call {job.customer.phone}
                  </a>
                ) : null}

                {primaryNext ? (
                  <div className="mt-4 space-y-2 border-t border-[#eaede9] pt-4">
                    {(() => {
                      const cfg = getBigActionConfig(primaryNext);
                      return (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusTap(job, primaryNext)}
                          className={`min-h-[52px] w-full rounded-md px-4 py-3 text-base font-bold transition disabled:opacity-50 ${cfg.cls}`}
                        >
                          {isBusy ? "Updating..." : cfg.label}
                        </button>
                      );
                    })()}

                    {secondaryNext.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2">
                        {secondaryNext.map((nextStatus) => {
                          const cfg = getBigActionConfig(nextStatus);
                          return (
                            <button
                              key={nextStatus}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusTap(job, nextStatus)}
                              className={`min-h-[44px] rounded px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${cfg.cls}`}
                            >
                              {STATUS_LABELS[nextStatus]}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-4 border-t border-[#eaede9] pt-3 text-xs font-medium text-[#525b56]">
                    Completed
                    {job.completedAt
                      ? ` at ${formatTime(job.completedAt, company.timezone)}`
                      : ""}
                  </div>
                )}

                <form
                  onSubmit={(e) => handleAddFieldNote(e, job.id)}
                  className="mt-3 flex gap-2 border-t border-[#eaede9] pt-3"
                >
                  <input
                    type="text"
                    value={noteInputs[job.id] ?? ""}
                    onChange={(e) =>
                      setNoteInputs((prev) => ({
                        ...prev,
                        [job.id]: e.target.value,
                      }))
                    }
                    placeholder="Add field note..."
                    className="min-h-[44px] flex-1 rounded border border-[#d4d9d2] px-3 py-2 text-sm outline-none focus:border-[#161b18]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || !(noteInputs[job.id] ?? "").trim()}
                    aria-label="Send field note"
                    className="inline-flex min-h-[44px] items-center justify-center rounded bg-[#161b18] px-4 text-sm font-semibold text-[#ffffff] disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>

                {job.notes.length > 0 ? (
                  <ul className="mt-2.5 space-y-1.5">
                    {job.notes.slice(-2).map((n) => (
                      <li
                        key={n.id}
                        className="rounded bg-[#f4f5f3] px-2.5 py-1.5 text-xs text-[#525b56]"
                      >
                        <span className="font-semibold text-[#161b18]">
                          {n.authorName}:
                        </span>{" "}
                        {n.body}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
