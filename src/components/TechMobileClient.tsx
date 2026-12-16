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
  STATUS_BAR_BG,
} from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";
import { Logo } from "@/components/Logo";

function getSecondaryActionCls(status: JobStatus): string {
  switch (status) {
    case "EN_ROUTE":
      return "border border-[#175f9e] bg-[#f7fafc] text-[#175f9e] hover:bg-[#e2eaf1]";
    case "ON_SITE":
      return "border border-[#14704a] bg-[#f7fafc] text-[#14704a] hover:bg-[#e2eaf1]";
    case "COMPLETED":
      return "border border-[#081a30] bg-[#081a30] text-[#edf3f8] hover:bg-[#0d2748]";
    case "NEEDS_FOLLOW_UP":
      return "border border-[#d9480f] bg-[#f7fafc] text-[#b93c0b] hover:bg-[#e2eaf1]";
    case "SCHEDULED":
      return "border border-[#b4c5d4] bg-[#f7fafc] text-[#0d2138] hover:bg-[#e2eaf1]";
  }
}

function getPrimaryActionLabel(status: JobStatus): string {
  switch (status) {
    case "EN_ROUTE":
      return "Start Route (En route)";
    case "ON_SITE":
      return "Arrived On Site";
    case "COMPLETED":
      return "Mark Job Completed";
    case "NEEDS_FOLLOW_UP":
      return "Flag Needs Follow-up";
    case "SCHEDULED":
      return "Return to Scheduled";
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
  const [focusedJobId, setFocusedJobId] = useState<string | null>(null);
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

  const completedTechJobsCount = useMemo(
    () =>
      jobs.filter(
        (job) => job.technicianId === selectedTechId && job.status === "COMPLETED"
      ).length,
    [jobs, selectedTechId]
  );

  const currentJob = useMemo(() => {
    if (techJobs.length === 0) return null;
    if (focusedJobId) {
      const match = techJobs.find((j) => j.id === focusedJobId);
      if (match) return match;
    }
    return (
      techJobs.find((j) => j.status === "ON_SITE") ??
      techJobs.find((j) => j.status === "EN_ROUTE") ??
      techJobs[0]
    );
  }, [techJobs, focusedJobId]);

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

  const currentAllowed = currentJob
    ? getAllowedNextStatuses(currentJob.status)
    : [];
  const currentPrimaryNext =
    currentAllowed.find(
      (s) => s === "EN_ROUTE" || s === "ON_SITE" || s === "COMPLETED"
    ) ?? currentAllowed[0];
  const currentSecondaryNext = currentAllowed.filter(
    (s) => s !== currentPrimaryNext
  );

  return (
    <div className="mx-auto max-w-lg space-y-3 overflow-x-hidden pb-10 text-[13px]">
      <section className="border border-[#b4c5d4] bg-[#f7fafc]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c3858] bg-[#081a30] px-4 py-3 text-[#edf3f8]">
          <div className="flex items-center gap-2.5">
            <Logo size={22} variant="dark" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9db4ca]">
                Technician route view
              </p>
              <h1 className="font-cond text-[30px] font-bold uppercase leading-none tracking-wide text-[#edf3f8]">
                Today&apos;s stops
              </h1>
            </div>
          </div>
          <LiveIndicator
            dark
            state={connectionState}
            lastUpdatedLabel={formatTime(lastUpdatedAt, company.timezone)}
          />
        </div>

        <div className="space-y-3 p-3.5">
          <div>
            <label
              htmlFor="tech-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
            >
              Active technician
            </label>
            <select
              id="tech-select"
              value={selectedTechId}
              onChange={(e) => {
                setSelectedTechId(e.target.value);
                setFocusedJobId(null);
              }}
              className="mt-1 min-h-[44px] w-full rounded-[2px] border border-[#b4c5d4] bg-[#e2eaf1] px-3 py-2 text-[14px] font-semibold text-[#0d2138] outline-none focus:border-[#0d2138]"
            >
              {activeTechs.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.name} {tech.vanNumber ? `(${tech.vanNumber})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between border-t border-[#b4c5d4] pt-2.5 text-[12px]">
            <span className="font-mono-num font-medium text-[#4d6379]">
              {techJobs.length} stop{techJobs.length === 1 ? "" : "s"} in queue
            </span>
            <button
              type="button"
              aria-pressed={showCompleted}
              onClick={() => setShowCompleted((v) => !v)}
              className="rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-1.5 text-[12px] font-semibold text-[#0d2138] hover:bg-[#e2eaf1]"
            >
              {showCompleted ? "Hide completed" : "Show completed"}
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          className="border border-[#d9480f] bg-[#f7fafc] px-4 py-3 text-[13px] font-semibold text-[#b93c0b]"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {!currentJob ? (
        !showCompleted && completedTechJobsCount > 0 ? (
          <div className="border border-[#b4c5d4] bg-[#f7fafc] p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#14704a]">
              Route complete
            </p>
            <p className="mt-1 text-[15px] font-bold text-[#0d2138]">
              All stops done for this route.
            </p>
            <p className="mt-1 text-[13px] text-[#4d6379]">
              {completedTechJobsCount} completed stop
              {completedTechJobsCount === 1 ? "" : "s"} hidden.
            </p>
            <button
              type="button"
              onClick={() => setShowCompleted(true)}
              className="mt-3 min-h-[44px] rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3.5 py-2 text-[12px] font-semibold text-[#0d2138] hover:bg-[#e2eaf1]"
            >
              Show completed
            </button>
          </div>
        ) : (
          <div className="border border-[#b4c5d4] bg-[#f7fafc] p-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Queue empty
            </p>
            <p className="mt-1 text-[15px] font-bold text-[#0d2138]">
              No open jobs on this route right now.
            </p>
            <p className="mt-1 text-[13px] text-[#4d6379]">
              New assignments from the dispatcher board appear here automatically.
            </p>
          </div>
        )
      ) : (
        <>
          <article className="border border-[#7f9ab0] bg-[#f7fafc]">
            <div className="flex items-center justify-between gap-2 border-b border-[#1c3858] bg-[#0d2748] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#d9480f] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Current stop
                </span>
                <span className="font-mono-num text-[13px] font-bold text-[#edf3f8]">
                  {currentJob.jobNumber}
                </span>
                <PriorityBadge priority={currentJob.priority} />
              </div>
              <JobStatusBadge status={currentJob.status} />
            </div>

            <div className="p-4">
              <h2 className="text-[22px] font-bold leading-snug text-[#0d2138]">
                {currentJob.title}
              </h2>

              <div className="mt-2.5 space-y-1.5 text-[13px] text-[#4d6379]">
                <p className="flex items-center gap-2 font-medium text-[#0d2138]">
                  <User className="h-4 w-4 shrink-0 text-[#4d6379]" />
                  <span className="min-w-0 truncate">
                    {currentJob.customer.name}
                    {currentJob.customer.contactName &&
                    currentJob.customer.contactName !== currentJob.customer.name
                      ? ` - ${currentJob.customer.contactName}`
                      : ""}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="break-words">{currentJob.serviceAddress}</span>
                </p>
                <p className="font-mono-num flex items-center gap-2 text-[12px] font-medium text-[#0d2138]">
                  <Clock className="h-4 w-4 shrink-0 text-[#4d6379]" />
                  <span>
                    {formatTimeRange(
                      currentJob.scheduledStartAt,
                      currentJob.scheduledEndAt,
                      company.timezone
                    )}
                  </span>
                </p>
              </div>

              {currentJob.customer.accessNotes ? (
                <div className="mt-3 border border-[#b4c5d4] bg-[#e2eaf1] px-3 py-2 text-[12px] text-[#0d2138]">
                  <span className="font-bold">Access note:</span>{" "}
                  {currentJob.customer.accessNotes}
                </div>
              ) : null}

              {currentJob.summary ? (
                <p className="mt-2.5 text-[13px] text-[#4d6379]">
                  {currentJob.summary}
                </p>
              ) : null}

              {currentJob.customer.phone ? (
                <a
                  href={`tel:${currentJob.customer.phone}`}
                  className="font-mono-num mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#b4c5d4] bg-[#e2eaf1] px-4 py-2 text-[13px] font-semibold text-[#0d2138] active:bg-[#c3d2de]"
                >
                  <Phone className="h-4 w-4" />
                  Call {currentJob.customer.phone}
                </a>
              ) : null}

              {currentPrimaryNext ? (
                <div className="mt-4 space-y-2 border-t border-[#b4c5d4] pt-4">
                  <button
                    type="button"
                    disabled={busyJobId === currentJob.id}
                    onClick={() => handleStatusTap(currentJob, currentPrimaryNext)}
                    className="min-h-[52px] w-full rounded-[2px] bg-[#d9480f] px-4 py-3 text-[15px] font-bold text-[#ffffff] transition hover:bg-[#b93c0b] disabled:opacity-50"
                  >
                    {busyJobId === currentJob.id
                      ? "Updating..."
                      : getPrimaryActionLabel(currentPrimaryNext)}
                  </button>

                  {currentSecondaryNext.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {currentSecondaryNext.map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={busyJobId === currentJob.id}
                          onClick={() => handleStatusTap(currentJob, nextStatus)}
                          className={`min-h-[44px] rounded-[2px] px-3 py-2 text-[12px] font-semibold transition disabled:opacity-50 ${getSecondaryActionCls(
                            nextStatus
                          )}`}
                        >
                          {STATUS_LABELS[nextStatus]}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="font-mono-num mt-4 border-t border-[#b4c5d4] pt-3 text-[12px] font-medium text-[#4d6379]">
                  Completed
                  {currentJob.completedAt
                    ? ` at ${formatTime(currentJob.completedAt, company.timezone)}`
                    : ""}
                </div>
              )}

              <form
                onSubmit={(e) => handleAddFieldNote(e, currentJob.id)}
                className="mt-3 space-y-1.5 border-t border-[#b4c5d4] pt-3"
              >
                <label
                  htmlFor={`tech-field-note-${currentJob.id}`}
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]"
                >
                  Field note
                </label>
                <div className="flex gap-2">
                  <input
                    id={`tech-field-note-${currentJob.id}`}
                    type="text"
                    value={noteInputs[currentJob.id] ?? ""}
                    onChange={(e) =>
                      setNoteInputs((prev) => ({
                        ...prev,
                        [currentJob.id]: e.target.value,
                      }))
                    }
                    placeholder="Add field note..."
                    className="min-h-[44px] min-w-0 flex-1 rounded-[2px] border border-[#b4c5d4] px-3 py-2 text-[14px] text-[#0d2138] outline-none focus:border-[#0d2138]"
                  />
                  <button
                    type="submit"
                    disabled={
                      busyJobId === currentJob.id ||
                      !(noteInputs[currentJob.id] ?? "").trim()
                    }
                    title={
                      !(noteInputs[currentJob.id] ?? "").trim()
                        ? "Write a note first"
                        : undefined
                    }
                    aria-label="Send field note"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[2px] bg-[#081a30] px-4 text-[13px] font-semibold text-[#edf3f8] disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>

              {currentJob.notes.length > 0 ? (
                <ul className="mt-2.5 divide-y divide-[#b4c5d4] border border-[#b4c5d4] bg-[#e2eaf1]">
                  {currentJob.notes.slice(-2).map((n) => (
                    <li key={n.id} className="px-2.5 py-1.5 text-[12px] text-[#4d6379]">
                      <span className="font-semibold text-[#0d2138]">
                        {n.authorName}:
                      </span>{" "}
                      {n.body}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </article>

          <section className="border border-[#b4c5d4] bg-[#f7fafc]">
            <div className="flex items-center justify-between border-b border-[#b4c5d4] bg-[#e2eaf1] px-3.5 py-2">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#4d6379]">
                Route Schedule ({techJobs.length})
              </h2>
              <span className="text-[10px] uppercase tracking-wider text-[#4d6379]">
                Tap row to focus
              </span>
            </div>

            <div className="ledger-zebra divide-y divide-[#b4c5d4]">
              {techJobs.map((job) => {
                const isSelected = job.id === currentJob.id;
                const tickCls = STATUS_BAR_BG[job.status] ?? "bg-[#4d6379]";
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setFocusedJobId(job.id)}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                      isSelected ? "bg-[#e2eaf1]" : "bg-[#f7fafc] hover:bg-[#e2eaf1]/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`h-2.5 w-2.5 shrink-0 ${tickCls}`} aria-hidden="true" />
                        <span className="font-mono-num text-[12px] font-bold text-[#0d2138]">
                          {job.jobNumber}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#4d6379]">
                          {formatTimeRange(
                            job.scheduledStartAt,
                            job.scheduledEndAt,
                            company.timezone
                          )}
                        </span>
                        <PriorityBadge priority={job.priority} />
                      </div>
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-[#0d2138]">
                        {job.title}
                      </p>
                      <p className="truncate text-[11px] text-[#4d6379]">
                        {job.customer.name} · {job.serviceAddress}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <JobStatusBadge status={job.status} />
                      {isSelected ? (
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#d9480f]">
                          Active
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
