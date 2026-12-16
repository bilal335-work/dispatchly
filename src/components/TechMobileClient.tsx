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
      return "border border-[#55687a] bg-[#fbfcfd] text-[#55687a] hover:bg-[#e6ebef]";
    case "ON_SITE":
      return "border border-[#2f7a52] bg-[#fbfcfd] text-[#2f7a52] hover:bg-[#e6ebef]";
    case "COMPLETED":
      return "border border-[#e6ebef] bg-[#e6ebef] text-[#182a3d] hover:bg-[#e6ebef]";
    case "NEEDS_FOLLOW_UP":
      return "border border-[#c2410c] bg-[#fbfcfd] text-[#9a3412] hover:bg-[#e6ebef]";
    case "SCHEDULED":
      return "bg-[#fbfcfd] text-[#182a3d] hover:bg-[#e6ebef]";
  }
}

function getPrimaryActionLabel(status: JobStatus): string {
  switch (status) {
    case "EN_ROUTE":
      return "Start route";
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
      <section className="bg-[#fbfcfd]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d7dfe6] px-4 py-3 text-[#182a3d]">
          <div className="flex items-center gap-2.5">
            <Logo size={22} variant="dark" />
            <div>
              <h1 className="text-[24px] font-semibold leading-tight text-[#182a3d]">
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
              className="block text-[12px] font-medium text-[#55687a]"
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
              className="mt-1 min-h-[44px] w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-3 py-2 text-[14px] font-medium text-[#182a3d] outline-none focus:border-[#182a3d]"
            >
              {activeTechs.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.name} {tech.vanNumber ? `(${tech.vanNumber})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between border-t border-[#d7dfe6] pt-2.5 text-[12px]">
            <span className="tabular-nums font-medium text-[#55687a]">
              {techJobs.length} stop{techJobs.length === 1 ? "" : "s"} in queue
            </span>
            <button
              type="button"
              aria-pressed={showCompleted}
              onClick={() => setShowCompleted((v) => !v)}
              className="rounded-md bg-[#fbfcfd] px-3 py-1.5 text-[12px] font-semibold text-[#182a3d] hover:bg-[#e6ebef]"
            >
              {showCompleted ? "Hide completed" : "Show completed"}
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div
          className="border border-[#c2410c] bg-[#fbfcfd] px-4 py-3 text-[13px] font-semibold text-[#9a3412]"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {!currentJob ? (
        !showCompleted && completedTechJobsCount > 0 ? (
          <div className="bg-[#fbfcfd] p-6">
            <p className="text-[11px] font-semibold text-[#2f7a52]">
              Route complete
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#182a3d]">
              All stops done for this route.
            </p>
            <p className="mt-1 text-[13px] text-[#55687a]">
              {completedTechJobsCount} completed stop
              {completedTechJobsCount === 1 ? "" : "s"} hidden.
            </p>
            <button
              type="button"
              onClick={() => setShowCompleted(true)}
              className="mt-3 min-h-[44px] rounded-md bg-[#fbfcfd] px-3.5 py-2 text-[12px] font-semibold text-[#182a3d] hover:bg-[#e6ebef]"
            >
              Show completed
            </button>
          </div>
        ) : (
          <div className="bg-[#fbfcfd] p-6">
            <p className="text-[12px] font-medium text-[#55687a]">
              Queue empty
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#182a3d]">
              No open jobs on this route right now.
            </p>
            <p className="mt-1 text-[13px] text-[#55687a]">
              New assignments from the dispatcher board appear here automatically.
            </p>
          </div>
        )
      ) : (
        <>
          <article className="bg-[#fbfcfd]">
            <div className="flex items-center justify-between gap-2 border-b border-[#d7dfe6] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-medium text-[#55687a]">Current stop</span>
                <span className="tabular-nums text-[13px] font-semibold text-[#182a3d]">
                  {currentJob.jobNumber}
                </span>
                <PriorityBadge priority={currentJob.priority} />
              </div>
              <JobStatusBadge status={currentJob.status} />
            </div>

            <div className="p-4">
              <h2 className="text-[22px] font-semibold leading-snug text-[#182a3d]">
                {currentJob.title}
              </h2>

              <div className="mt-2.5 space-y-1.5 text-[13px] text-[#55687a]">
                <p className="flex items-center gap-2 font-medium text-[#182a3d]">
                  <User className="h-4 w-4 shrink-0 text-[#55687a]" />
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
                <p className="tabular-nums flex items-center gap-2 text-[12px] font-medium text-[#182a3d]">
                  <Clock className="h-4 w-4 shrink-0 text-[#55687a]" />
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
                <div className="mt-3 bg-[#e6ebef] px-3 py-2.5 text-[13px] text-[#182a3d]">
                  <span className="font-semibold">Access note:</span>{" "}
                  {currentJob.customer.accessNotes}
                </div>
              ) : null}

              {currentJob.summary ? (
                <p className="mt-2.5 text-[13px] text-[#55687a]">
                  {currentJob.summary}
                </p>
              ) : null}

              {currentJob.customer.phone ? (
                <a
                  href={`tel:${currentJob.customer.phone}`}
                  className="tabular-nums mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[#d7dfe6] bg-[#e6ebef] px-4 py-2 text-[13px] font-semibold text-[#182a3d] active:bg-[#d7dfe6]"
                >
                  <Phone className="h-4 w-4" />
                  Call {currentJob.customer.phone}
                </a>
              ) : null}

              {currentPrimaryNext ? (
                <div className="mt-4 space-y-2 border-t border-[#d7dfe6] pt-4">
                  <button
                    type="button"
                    disabled={busyJobId === currentJob.id}
                    onClick={() => handleStatusTap(currentJob, currentPrimaryNext)}
                    className="min-h-[52px] w-full rounded-md bg-[#182a3d] px-4 py-3 text-[15px] font-semibold text-[#ffffff] transition hover:bg-[#22394f] disabled:opacity-50"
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
                          className={`min-h-[44px] rounded-md px-3 py-2 text-[12px] font-semibold transition disabled:opacity-50 ${getSecondaryActionCls(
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
                <div className="tabular-nums mt-4 border-t border-[#d7dfe6] pt-3 text-[12px] font-medium text-[#55687a]">
                  Completed
                  {currentJob.completedAt
                    ? ` at ${formatTime(currentJob.completedAt, company.timezone)}`
                    : ""}
                </div>
              )}

              <form
                onSubmit={(e) => handleAddFieldNote(e, currentJob.id)}
                className="mt-3 space-y-1.5 border-t border-[#d7dfe6] pt-3"
              >
                <label
                  htmlFor={`tech-field-note-${currentJob.id}`}
                  className="block text-[12px] font-medium text-[#55687a]"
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
                    className="min-h-[44px] min-w-0 flex-1 rounded-md border border-[#d7dfe6] px-3 py-2 text-[14px] text-[#182a3d] outline-none focus:border-[#182a3d]"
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
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-md bg-[#e6ebef] px-4 text-[13px] font-semibold text-[#182a3d] disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>

              {currentJob.notes.length > 0 ? (
                <ul className="mt-2.5 divide-y divide-[#d7dfe6] border-y border-[#d7dfe6]">
                  {currentJob.notes.slice(-2).map((n) => (
                    <li key={n.id} className="px-2.5 py-1.5 text-[12px] text-[#55687a]">
                      <span className="font-semibold text-[#182a3d]">
                        {n.authorName}:
                      </span>{" "}
                      {n.body}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </article>

          <section className="bg-[#fbfcfd]">
            <div className="flex items-center justify-between border-b border-[#d7dfe6] px-3.5 py-2">
              <h2 className="text-[12px] font-medium text-[#55687a]">
                Route Schedule ({techJobs.length})
              </h2>
              <span className="text-[12px] text-[#55687a]">
                Tap row to focus
              </span>
            </div>

            <div className="divide-y divide-[#d7dfe6]">
              {techJobs.map((job) => {
                const isSelected = job.id === currentJob.id;
                const tickCls = STATUS_BAR_BG[job.status] ?? "bg-[#55687a]";
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setFocusedJobId(job.id)}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                      isSelected ? "bg-[#e6ebef]" : "bg-[#fbfcfd] hover:bg-[#e6ebef]/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`h-2.5 w-2.5 shrink-0 ${tickCls}`} aria-hidden="true" />
                        <span className="tabular-nums text-[12px] font-semibold text-[#182a3d]">
                          {job.jobNumber}
                        </span>
                        <span className="tabular-nums text-[11px] text-[#55687a]">
                          {formatTimeRange(
                            job.scheduledStartAt,
                            job.scheduledEndAt,
                            company.timezone
                          )}
                        </span>
                        <PriorityBadge priority={job.priority} />
                      </div>
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-[#182a3d]">
                        {job.title}
                      </p>
                      <p className="truncate text-[11px] text-[#55687a]">
                        {job.customer.name} · {job.serviceAddress}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <JobStatusBadge status={job.status} />
                      {isSelected ? (
                        <span className="text-[12px] font-semibold text-[#c2410c]">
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
