"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Smartphone,
} from "lucide-react";
import { findTechnicianConflicts } from "@/lib/dispatch/conflicts";
import { isJobOverdue } from "@/lib/dispatch/reports";
import {
  JOB_STATUSES,
  STATUS_LABELS,
  getAllowedNextStatuses,
  type JobStatus,
} from "@/lib/dispatch/state-machine";
import {
  formatDateHeading,
  formatTime,
  formatTimeRange,
  getTodayDateStr,
} from "@/lib/format";
import type {
  DispatchCompany,
  DispatchCustomer,
  DispatchJob,
  DispatchTechnician,
} from "@/lib/types";
import {
  JobStatusBadge,
  LiveIndicator,
  PriorityBadge,
} from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";
import { NewJobModal } from "@/components/NewJobModal";
import { JobDetailDrawer } from "@/components/JobDetailDrawer";

function getQuickNextAction(status: string): {
  toStatus: JobStatus;
  label: string;
} | null {
  switch (status) {
    case "SCHEDULED":
      return { toStatus: "EN_ROUTE", label: "Dispatch" };
    case "EN_ROUTE":
      return { toStatus: "ON_SITE", label: "On site" };
    case "ON_SITE":
      return { toStatus: "COMPLETED", label: "Complete" };
    case "NEEDS_FOLLOW_UP":
      return { toStatus: "EN_ROUTE", label: "Re-dispatch" };
    default:
      return null;
  }
}

export function DispatchBoardClient({
  company,
  initialDateStr,
  initialJobs,
  initialTechnicians,
  initialCustomers,
  initialSelectedJobId,
}: {
  company: DispatchCompany;
  initialDateStr: string;
  initialJobs: DispatchJob[];
  initialTechnicians: DispatchTechnician[];
  initialCustomers: DispatchCustomer[];
  initialSelectedJobId?: string;
}) {
  const [dateStr, setDateStr] = useState(initialDateStr);
  const [jobs, setJobs] = useState<DispatchJob[]>(initialJobs);
  const [technicians, setTechnicians] =
    useState<DispatchTechnician[]>(initialTechnicians);
  const [customers, setCustomers] =
    useState<DispatchCustomer[]>(initialCustomers);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    initialSelectedJobId ?? null
  );
  const [newJobOpen, setNewJobOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [transitioningId, setTransitioningId] = useState<string | null>(null);

  const fetchBoard = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        date: dateStr,
        includeOverdue: "true",
      });
      const res = await fetch(`/api/jobs?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        jobs: DispatchJob[];
        technicians: DispatchTechnician[];
        customers: DispatchCustomer[];
      };
      setJobs(data.jobs);
      setTechnicians(data.technicians);
      setCustomers(data.customers);
    } catch {
      // Keep current snapshot on transient error
    }
  }, [dateStr]);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  const { connectionState, lastUpdatedAt, markUpdatedNow } = useDispatchRealtime({
    streamUrl: "/api/realtime/board",
    eventName: "dispatch",
    onEvent: fetchBoard,
  });

  const activeTechnicians = useMemo(
    () => technicians.filter((t) => t.isActive),
    [technicians]
  );

  const now = new Date();

  // Identify jobs that currently overlap another active job on the same technician.
  const conflictJobIds = useMemo(() => {
    const flagged = new Set<string>();
    const existingForCheck = jobs.map((j) => ({
      id: j.id,
      jobNumber: j.jobNumber,
      title: j.title,
      technicianId: j.technicianId,
      status: j.status,
      scheduledStartAt: new Date(j.scheduledStartAt),
      scheduledEndAt: new Date(j.scheduledEndAt),
      customerName: j.customer.name,
    }));

    for (const job of jobs) {
      if (!job.technicianId || job.status === "COMPLETED") continue;
      const overlaps = findTechnicianConflicts(
        {
          technicianId: job.technicianId,
          scheduledStartAt: new Date(job.scheduledStartAt),
          scheduledEndAt: new Date(job.scheduledEndAt),
          excludeJobId: job.id,
        },
        existingForCheck
      );
      if (overlaps.length > 0) {
        flagged.add(job.id);
      }
    }
    return flagged;
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (statusFilter !== "ALL" && job.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        job.jobNumber.toLowerCase().includes(q) ||
        job.title.toLowerCase().includes(q) ||
        job.customer.name.toLowerCase().includes(q) ||
        job.serviceAddress.toLowerCase().includes(q) ||
        (job.technician?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [jobs, statusFilter, search]);

  const unassignedJobs = useMemo(
    () => filteredJobs.filter((j) => !j.technicianId),
    [filteredJobs]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<JobStatus, number> = {
      SCHEDULED: 0,
      EN_ROUTE: 0,
      ON_SITE: 0,
      COMPLETED: 0,
      NEEDS_FOLLOW_UP: 0,
    };
    let overdue = 0;
    for (const job of jobs) {
      if (job.status in counts) {
        counts[job.status as JobStatus] += 1;
      }
      if (
        isJobOverdue(
          {
            status: job.status,
            scheduledStartAt: new Date(job.scheduledStartAt),
            scheduledEndAt: new Date(job.scheduledEndAt),
          },
          now
        )
      ) {
        overdue += 1;
      }
    }
    return { counts, overdue, unassigned: jobs.filter((j) => !j.technicianId).length };
  }, [jobs, now]);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  function shiftDate(days: number) {
    const next = DateTime.fromISO(dateStr, { zone: company.timezone })
      .plus({ days })
      .toISODate();
    if (next) setDateStr(next);
  }

  async function handleQuickTransition(job: DispatchJob, toStatus: JobStatus) {
    const allowed = getAllowedNextStatuses(job.status);
    if (!allowed.includes(toStatus)) return;
    setTransitioningId(job.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toStatus, authorRole: "DISPATCHER" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not update job status.");
      }
      await fetchBoard();
      markUpdatedNow();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setTransitioningId(null);
    }
  }

  function renderJobCard(job: DispatchJob) {
    const overdue = isJobOverdue(
      {
        status: job.status,
        scheduledStartAt: new Date(job.scheduledStartAt),
        scheduledEndAt: new Date(job.scheduledEndAt),
      },
      now
    );
    const hasConflict = conflictJobIds.has(job.id);
    const quick = getQuickNextAction(job.status);

    return (
      <article
        key={job.id}
        className={`rounded border bg-[#ffffff] p-3 transition hover:border-[#161b18] ${
          job.priority === "URGENT"
            ? "border-l-4 border-[#d4d9d2] border-l-[#c24914]"
            : "border-[#d4d9d2]"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedJobId(job.id)}
            className="text-left focus:outline-none"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-num text-xs font-bold text-[#525b56]">
                {job.jobNumber}
              </span>
              <PriorityBadge priority={job.priority} />
              {overdue ? (
                <span className="rounded border border-red-300 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-800">
                  Overdue
                </span>
              ) : null}
              {hasConflict ? (
                <span className="inline-flex items-center gap-0.5 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  Overlap
                </span>
              ) : null}
            </div>
          </button>
          <JobStatusBadge status={job.status} />
        </div>

        <button
          type="button"
          onClick={() => setSelectedJobId(job.id)}
          className="mt-1.5 block w-full text-left"
        >
          <h3 className="text-sm font-semibold leading-snug text-[#161b18]">
            {job.title}
          </h3>
          <p className="mt-1 text-xs font-medium text-[#161b18]">
            {job.customer.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#525b56]">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{job.serviceAddress}</span>
          </p>
        </button>

        <div className="mt-2.5 flex items-center justify-between border-t border-[#eaede9] pt-2 text-xs">
          <span className="font-mono-num inline-flex items-center gap-1 text-[#525b56]">
            <Clock className="h-3 w-3" />
            {formatTimeRange(
              job.scheduledStartAt,
              job.scheduledEndAt,
              company.timezone
            )}
          </span>

          <div className="flex items-center gap-1.5">
            {job.notes.length > 0 ? (
              <span
                className="font-mono-num inline-flex items-center gap-0.5 text-[11px] text-[#525b56]"
                title={`${job.notes.length} note(s)`}
              >
                <MessageSquare className="h-3 w-3" />
                {job.notes.length}
              </span>
            ) : null}
            {quick ? (
              <button
                type="button"
                disabled={transitioningId === job.id}
                onClick={() => handleQuickTransition(job, quick.toStatus)}
                className="rounded border border-[#161b18] bg-[#ffffff] px-2 py-0.5 text-[11px] font-semibold text-[#161b18] transition hover:bg-[#161b18] hover:text-[#ffffff] disabled:opacity-50"
              >
                {transitioningId === job.id ? "..." : quick.label}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSelectedJobId(job.id)}
                className="rounded border border-[#d4d9d2] px-2 py-0.5 text-[11px] font-medium text-[#525b56] hover:bg-[#eaede9]"
              >
                Inspect
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-4">
      {company.isDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <span>
            <strong>Fictional demo company:</strong> Alder Creek Plumbing &amp; HVAC.
            Jobs, technicians, and customer records are sample data in local SQLite.
          </span>
          <Link
            href="/tech"
            className="inline-flex items-center gap-1 font-semibold underline hover:text-amber-800"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Try technician mobile view side-by-side
          </Link>
        </div>
      ) : null}

      <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#525b56]">
              Dispatch Board · {company.timezone}
            </p>
            <h1 className="text-xl font-bold text-[#161b18]">
              {formatDateHeading(dateStr, company.timezone)}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LiveIndicator
              state={connectionState}
              lastUpdatedLabel={formatTime(lastUpdatedAt, company.timezone)}
            />

            <div className="inline-flex items-center rounded border border-[#d4d9d2] bg-[#f4f5f3]">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="px-2 py-1.5 text-[#525b56] hover:text-[#161b18]"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDateStr(getTodayDateStr(company.timezone))}
                className="border-x border-[#d4d9d2] px-2.5 py-1 text-xs font-semibold text-[#161b18] hover:bg-[#eaede9]"
              >
                Today
              </button>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                aria-label="Select dispatch date"
                className="font-mono-num bg-transparent px-2 py-1 text-xs text-[#161b18] outline-none"
              />
              <button
                type="button"
                onClick={() => shiftDate(1)}
                className="border-l border-[#d4d9d2] px-2 py-1.5 text-[#525b56] hover:text-[#161b18]"
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setNewJobOpen(true)}
              className="inline-flex items-center gap-1.5 rounded bg-[#c24914] px-3.5 py-1.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#9f390d]"
            >
              <Plus className="h-4 w-4" />
              New job
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eaede9] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${
                statusFilter === "ALL"
                  ? "bg-[#161b18] text-[#ffffff]"
                  : "border border-[#d4d9d2] bg-[#ffffff] text-[#525b56] hover:bg-[#eaede9]"
              }`}
            >
              All ({jobs.length})
            </button>
            {JOB_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${
                  statusFilter === status
                    ? "bg-[#161b18] text-[#ffffff]"
                    : "border border-[#d4d9d2] bg-[#ffffff] text-[#525b56] hover:bg-[#eaede9]"
                }`}
              >
                {STATUS_LABELS[status]} ({statusCounts.counts[status]})
              </button>
            ))}
            {statusCounts.overdue > 0 ? (
              <Link
                href="/reports"
                className="ml-1 inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-900 hover:bg-red-100"
              >
                {statusCounts.overdue} overdue
              </Link>
            ) : null}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#525b56]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter job #, customer, address..."
              className="w-full rounded border border-[#d4d9d2] bg-[#f4f5f3] py-1.5 pl-8 pr-3 text-xs text-[#161b18] outline-none focus:border-[#161b18] focus:bg-[#ffffff]"
            />
          </div>
        </div>
      </section>

      {actionError ? (
        <div
          className="rounded border border-red-300 bg-red-50 px-4 py-2 text-xs font-medium text-red-900"
          role="alert"
        >
          {actionError}
        </div>
      ) : null}

      {unassignedJobs.length > 0 ? (
        <section className="rounded-md border border-[#c24914]/40 bg-[#ffffff] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#9f390d]">
              Unassigned Intake Queue ({unassignedJobs.length})
            </h2>
            <span className="text-xs text-[#525b56]">
              Click a job to assign a technician and check schedule overlaps
            </span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unassignedJobs.map((job) => renderJobCard(job))}
          </div>
        </section>
      ) : null}

      {activeTechnicians.length === 0 ? (
        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-8 text-center">
          <p className="text-sm font-semibold text-[#161b18]">
            No active technicians yet.
          </p>
          <p className="mt-1 text-xs text-[#525b56]">
            Add technicians on the Team page to start assigning jobs by lane.
          </p>
          <Link
            href="/team"
            className="mt-3 inline-block rounded bg-[#161b18] px-4 py-2 text-xs font-semibold text-[#ffffff]"
          >
            Add technicians
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {activeTechnicians.map((tech) => {
            const techJobs = filteredJobs.filter(
              (j) => j.technicianId === tech.id
            );
            const activeCount = techJobs.filter(
              (j) => j.status !== "COMPLETED"
            ).length;

            return (
              <div
                key={tech.id}
                className="flex flex-col rounded-md border border-[#d4d9d2] bg-[#eaede9]/70"
              >
                <div className="flex items-start justify-between border-b border-[#d4d9d2] bg-[#ffffff] px-3.5 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[#161b18]">
                        {tech.name}
                      </h2>
                      {tech.vanNumber ? (
                        <span className="font-mono-num rounded border border-[#d4d9d2] bg-[#f4f5f3] px-1.5 py-0.5 text-[11px] font-semibold text-[#525b56]">
                          {tech.vanNumber}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-[#525b56]">
                      {tech.specialty}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num rounded bg-[#eaede9] px-2 py-0.5 text-xs font-bold text-[#161b18]">
                      {activeCount}/{techJobs.length}
                    </span>
                    <Link
                      href={`/tech?techId=${tech.id}`}
                      title={`Open ${tech.name}'s mobile route`}
                      className="rounded border border-[#d4d9d2] p-1 text-[#525b56] hover:bg-[#eaede9] hover:text-[#161b18]"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 p-2.5">
                  {techJobs.length === 0 ? (
                    <div className="rounded border border-dashed border-[#d4d9d2] bg-[#ffffff]/60 p-4 text-center text-xs text-[#525b56]">
                      No matching jobs scheduled
                    </div>
                  ) : (
                    techJobs.map((job) => renderJobCard(job))
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <NewJobModal
        open={newJobOpen}
        defaultDateStr={dateStr}
        timezone={company.timezone}
        customers={customers}
        technicians={technicians}
        onClose={() => setNewJobOpen(false)}
        onCreated={async () => {
          await fetchBoard();
          markUpdatedNow();
        }}
      />

      <JobDetailDrawer
        job={selectedJob}
        technicians={technicians}
        timezone={company.timezone}
        onClose={() => setSelectedJobId(null)}
        onUpdated={async () => {
          await fetchBoard();
          markUpdatedNow();
        }}
      />
    </div>
  );
}
