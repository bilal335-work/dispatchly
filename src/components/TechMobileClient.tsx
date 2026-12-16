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
  STATUS_TICK_COLORS,
} from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";
import { Logo } from "@/components/Logo";

function getSecondaryActionCls(status: JobStatus): string {
  switch (status) {
    case "EN_ROUTE":
      return "border border-[#2563a8] bg-[#ffffff] text-[#2563a8] hover:bg-[#eef0f3]";
    case "ON_SITE":
      return "border border-[#1e7a4f] bg-[#ffffff] text-[#1e7a4f] hover:bg-[#eef0f3]";
    case "COMPLETED":
      return "border border-[#161d25] bg-[#161d25] text-[#eef1f4] hover:bg-[#232d39]";
    case "NEEDS_FOLLOW_UP":
      return "border border-[#d94f16] bg-[#ffffff] text-[#b53f0f] hover:bg-[#eef0f3]";
    case "SCHEDULED":
      return "border border-[#c6ccd3] bg-[#ffffff] text-[#1a222c] hover:bg-[#eef0f3]";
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
      <section className="border border-[#c6ccd3] bg-[#ffffff]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a3441] bg-[#161d25] px-4 py-3 text-[#eef1f4]">
          <div className="flex items-center gap-2.5">
            <Logo size={22} variant="dark" />
            <div>
              <p className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#93a1af]">
                Technician Route View
              </p>
              <h1 className="text-[16px] font-bold leading-tight text-[#eef1f4]">
                Today&apos;s Stops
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
              className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
              className="mt-1 min-h-[44px] w-full rounded-[2px] border border-[#c6ccd3] bg-[#eef0f3] px-3 py-2 text-[14px] font-semibold text-[#1a222c] outline-none focus:border-[#1a222c]"
            >
              {activeTechs.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.name} {tech.vanNumber ? `(${tech.vanNumber})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between border-t border-[#c6ccd3] pt-2.5 text-[12px]">
            <span className="font-mono-num font-medium text-[#5a6572]">
              {techJobs.length} stop{techJobs.length === 1 ? "" : "s"} in queue
            </span>
            <button
              type="button"
              aria-pressed={showCompleted}
              onClick={() => setShowCompleted((v) => !v)}
              className="rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-1.5 text-[12px] font-semibold text-[#1a222c] hover:bg-[#eef0f3]"
            >
              {showCompleted ? "Hide completed" : "Show completed"}
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          className="border border-[#d94f16] border-l-4 bg-[#ffffff] px-4 py-3 text-[13px] font-semibold text-[#b53f0f]"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {!currentJob ? (
        !showCompleted && completedTechJobsCount > 0 ? (
          <div className="border border-[#c6ccd3] bg-[#ffffff] p-6">
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#1e7a4f]">
              Route Complete
            </p>
            <p className="mt-1 text-[15px] font-bold text-[#1a222c]">
              All stops done for this route.
            </p>
            <p className="mt-1 text-[13px] text-[#5a6572]">
              {completedTechJobsCount} completed stop
              {completedTechJobsCount === 1 ? "" : "s"} hidden.
            </p>
            <button
              type="button"
              onClick={() => setShowCompleted(true)}
              className="mt-3 min-h-[44px] rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3.5 py-2 text-[12px] font-semibold text-[#1a222c] hover:bg-[#eef0f3]"
            >
              Show completed
            </button>
          </div>
        ) : (
          <div className="border border-[#c6ccd3] bg-[#ffffff] p-6">
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Queue Empty
            </p>
            <p className="mt-1 text-[15px] font-bold text-[#1a222c]">
              No open jobs on this route right now.
            </p>
            <p className="mt-1 text-[13px] text-[#5a6572]">
              New assignments from the dispatcher board appear here automatically.
            </p>
          </div>
        )
      ) : (
        <>
          <article
            className={`border border-[#aeb6c0] border-l-4 ${
              currentJob.priority === "URGENT"
                ? "border-l-[#d94f16]"
                : STATUS_TICK_COLORS[currentJob.status] ?? "border-l-[#161d25]"
            } bg-[#ffffff]`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#c6ccd3] bg-[#eef0f3] px-4 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num bg-[#161d25] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#eef1f4]">
                  Current Stop
                </span>
                <span className="font-mono-num text-[13px] font-bold text-[#1a222c]">
                  {currentJob.jobNumber}
                </span>
                <PriorityBadge priority={currentJob.priority} />
              </div>
              <JobStatusBadge status={currentJob.status} />
            </div>

            <div className="p-4">
              <h2 className="text-[18px] font-bold leading-snug text-[#1a222c]">
                {currentJob.title}
              </h2>

              <div className="mt-2.5 space-y-1.5 text-[13px] text-[#5a6572]">
                <p className="flex items-center gap-2 font-medium text-[#1a222c]">
                  <User className="h-4 w-4 shrink-0 text-[#5a6572]" />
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
                <p className="font-mono-num flex items-center gap-2 text-[12px] font-medium text-[#1a222c]">
                  <Clock className="h-4 w-4 shrink-0 text-[#5a6572]" />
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
                <div className="mt-3 border border-[#c6ccd3] border-l-[3px] border-l-[#d94f16] bg-[#eef0f3] px-3 py-2 text-[12px] text-[#1a222c]">
                  <span className="font-bold">Access note:</span>{" "}
                  {currentJob.customer.accessNotes}
                </div>
              ) : null}

              {currentJob.summary ? (
                <p className="mt-2.5 text-[13px] text-[#5a6572]">
                  {currentJob.summary}
                </p>
              ) : null}

              {currentJob.customer.phone ? (
                <a
                  href={`tel:${currentJob.customer.phone}`}
                  className="font-mono-num mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#c6ccd3] bg-[#eef0f3] px-4 py-2 text-[13px] font-semibold text-[#1a222c] active:bg-[#d8dde3]"
                >
                  <Phone className="h-4 w-4" />
                  Call {currentJob.customer.phone}
                </a>
              ) : null}

              {currentPrimaryNext ? (
                <div className="mt-4 space-y-2 border-t border-[#c6ccd3] pt-4">
                  <button
                    type="button"
                    disabled={busyJobId === currentJob.id}
                    onClick={() => handleStatusTap(currentJob, currentPrimaryNext)}
                    className="min-h-[52px] w-full rounded-[2px] bg-[#d94f16] px-4 py-3 text-[15px] font-bold text-[#ffffff] transition hover:bg-[#b53f0f] disabled:opacity-50"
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
                <div className="font-mono-num mt-4 border-t border-[#c6ccd3] pt-3 text-[12px] font-medium text-[#5a6572]">
                  Completed
                  {currentJob.completedAt
                    ? ` at ${formatTime(currentJob.completedAt, company.timezone)}`
                    : ""}
                </div>
              )}

              <form
                onSubmit={(e) => handleAddFieldNote(e, currentJob.id)}
                className="mt-3 space-y-1.5 border-t border-[#c6ccd3] pt-3"
              >
                <label
                  htmlFor={`tech-field-note-${currentJob.id}`}
                  className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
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
                    className="min-h-[44px] min-w-0 flex-1 rounded-[2px] border border-[#c6ccd3] px-3 py-2 text-[14px] text-[#1a222c] outline-none focus:border-[#1a222c]"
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
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[2px] bg-[#161d25] px-4 text-[13px] font-semibold text-[#eef1f4] disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>

              {currentJob.notes.length > 0 ? (
                <ul className="mt-2.5 divide-y divide-[#c6ccd3] border border-[#c6ccd3] bg-[#eef0f3]">
                  {currentJob.notes.slice(-2).map((n) => (
                    <li key={n.id} className="px-2.5 py-1.5 text-[12px] text-[#5a6572]">
                      <span className="font-semibold text-[#1a222c]">
                        {n.authorName}:
                      </span>{" "}
                      {n.body}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </article>

          <section className="border border-[#c6ccd3] bg-[#ffffff]">
            <div className="flex items-center justify-between border-b border-[#c6ccd3] bg-[#eef0f3] px-3.5 py-2">
              <h2 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
                Route Schedule ({techJobs.length})
              </h2>
              <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#5a6572]">
                Tap row to focus
              </span>
            </div>

            <div className="divide-y divide-[#c6ccd3]">
              {techJobs.map((job) => {
                const isSelected = job.id === currentJob.id;
                const tickCls =
                  STATUS_TICK_COLORS[job.status] ?? "border-l-[#5a6572]";
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setFocusedJobId(job.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-2 border-l-[3px] ${tickCls} px-3 py-2.5 text-left transition ${
                      isSelected ? "bg-[#eef0f3]" : "bg-[#ffffff] hover:bg-[#eef0f3]/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num text-[11px] font-bold text-[#1a222c]">
                          {job.jobNumber}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#5a6572]">
                          {formatTimeRange(
                            job.scheduledStartAt,
                            job.scheduledEndAt,
                            company.timezone
                          )}
                        </span>
                        <PriorityBadge priority={job.priority} />
                      </div>
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-[#1a222c]">
                        {job.title}
                      </p>
                      <p className="truncate text-[11px] text-[#5a6572]">
                        {job.customer.name} · {job.serviceAddress}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <JobStatusBadge status={job.status} />
                      {isSelected ? (
                        <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#d94f16]">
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
