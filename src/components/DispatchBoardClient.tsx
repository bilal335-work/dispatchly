"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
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
  isJobStatus,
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
  STATUS_BAR_BG,
} from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";
import { NewJobModal } from "@/components/NewJobModal";
import { JobDetailDrawer } from "@/components/JobDetailDrawer";
import { StatusFilterTabs } from "@/components/StatusFilterTabs";
import { ProgressButton } from "@/components/ProgressButton";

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

function formatHourTick(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function getJobLocalDateTime(iso: string, timezone: string): DateTime {
  return DateTime.fromISO(iso, { zone: "utc" }).setZone(timezone);
}

function formatSuburbAddress(address: string): string {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]}, ${parts[1]}`;
  }
  return address;
}

const BOARD_STATE_STORAGE_KEY = "dispatchly:board:state";
const BOARD_SCROLL_STORAGE_KEY = "dispatchly:board:scrollY";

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
  const [stateRestored, setStateRestored] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    initialSelectedJobId ?? null
  );
  const [newJobOpen, setNewJobOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [transitioningId, setTransitioningId] = useState<string | null>(null);
  const lastScrollYRef = useRef(0);
  const hasScrolledRef = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(BOARD_STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          dateStr?: unknown;
          statusFilter?: unknown;
          search?: unknown;
        };
        if (
          typeof parsed.dateStr === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(parsed.dateStr)
        ) {
          setDateStr(parsed.dateStr);
        }
        if (
          typeof parsed.statusFilter === "string" &&
          (parsed.statusFilter === "ALL" || isJobStatus(parsed.statusFilter))
        ) {
          setStatusFilter(parsed.statusFilter);
        }
        if (typeof parsed.search === "string") {
          setSearch(parsed.search);
        }
      }
    } catch {
      // Ignore storage access errors
    }
    setStateRestored(true);

    let rafId: number | null = null;
    try {
      const rawScroll = sessionStorage.getItem(BOARD_SCROLL_STORAGE_KEY);
      if (rawScroll !== null) {
        const savedY = Number(rawScroll);
        if (Number.isFinite(savedY) && savedY > 0) {
          rafId = window.requestAnimationFrame(() => {
            window.scrollTo(0, savedY);
            lastScrollYRef.current = savedY;
            try {
              sessionStorage.removeItem(BOARD_SCROLL_STORAGE_KEY);
            } catch {
              // Ignore storage access errors
            }
          });
        } else {
          sessionStorage.removeItem(BOARD_SCROLL_STORAGE_KEY);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    function handleScroll() {
      hasScrolledRef.current = true;
      lastScrollYRef.current = window.scrollY;
    }

    function persistScrollY() {
      if (!hasScrolledRef.current) return;
      try {
        sessionStorage.setItem(
          BOARD_SCROLL_STORAGE_KEY,
          String(lastScrollYRef.current)
        );
      } catch {
        // Ignore storage access errors
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pagehide", persistScrollY);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      persistScrollY();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pagehide", persistScrollY);
    };
  }, []);

  useEffect(() => {
    if (!stateRestored) return;
    try {
      sessionStorage.setItem(
        BOARD_STATE_STORAGE_KEY,
        JSON.stringify({ dateStr, statusFilter, search })
      );
    } catch {
      // Ignore storage access errors
    }
  }, [dateStr, statusFilter, search, stateRestored]);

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
  const nowDt = DateTime.fromJSDate(now, { zone: company.timezone });
  const todayDateStr = getTodayDateStr(company.timezone, now);
  const isViewingToday = dateStr === todayDateStr;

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

  const overdueJobs = useMemo(
    () =>
      filteredJobs.filter((j) =>
        isJobOverdue(
          {
            status: j.status,
            scheduledStartAt: new Date(j.scheduledStartAt),
            scheduledEndAt: new Date(j.scheduledEndAt),
          },
          now
        )
      ),
    [filteredJobs, now]
  );

  const attentionJobs = useMemo(() => {
    const seen = new Set<string>();
    const combined: Array<{
      job: DispatchJob;
      overdue: boolean;
      unassigned: boolean;
    }> = [];
    for (const job of overdueJobs) {
      seen.add(job.id);
      combined.push({
        job,
        overdue: true,
        unassigned: !job.technicianId,
      });
    }
    for (const job of unassignedJobs) {
      if (seen.has(job.id)) continue;
      seen.add(job.id);
      combined.push({
        job,
        overdue: false,
        unassigned: true,
      });
    }
    return combined;
  }, [overdueJobs, unassignedJobs]);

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
    return {
      counts,
      overdue,
      unassigned: jobs.filter((j) => !j.technicianId).length,
      active: jobs.filter((j) => j.status !== "COMPLETED").length,
    };
  }, [jobs, now]);

  const statusFilterOptions = useMemo(
    () => [
      { value: "ALL", label: "All", count: jobs.length },
      ...JOB_STATUSES.map((status) => ({
        value: status,
        label: STATUS_LABELS[status],
        count: statusCounts.counts[status],
      })),
    ],
    [jobs.length, statusCounts.counts]
  );

  const timelineConfig = useMemo(() => {
    let minHour = 7;
    let maxHour = 18;
    let hasPriorDayJobs = false;

    for (const job of filteredJobs) {
      if (!job.technicianId) continue;
      const startDt = getJobLocalDateTime(job.scheduledStartAt, company.timezone);
      const jobDate = startDt.toISODate();
      if (jobDate && jobDate < dateStr) {
        hasPriorDayJobs = true;
      } else {
        minHour = Math.min(minHour, startDt.hour);
        maxHour = Math.max(maxHour, startDt.hour);
      }
    }

    if (isViewingToday) {
      minHour = Math.min(minHour, nowDt.hour);
      maxHour = Math.max(maxHour, nowDt.hour);
    }

    const hours: number[] = [];
    for (let h = minHour; h <= maxHour; h += 1) {
      hours.push(h);
    }

    return {
      minHour,
      maxHour,
      hours,
      hasPriorDayJobs,
    };
  }, [filteredJobs, company.timezone, dateStr, isViewingToday, nowDt.hour]);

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
    // Optimistic: show the new status now, roll back if the server refuses.
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, status: toStatus } : j))
    );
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
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: job.status } : j))
      );
      setActionError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setTransitioningId(null);
    }
  }

  function renderJobRow(job: DispatchJob) {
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
    const tickCls = STATUS_BAR_BG[job.status] ?? "bg-[#55687a]";

    return (
      <article
        key={job.id}
        className="bg-[#fbfcfd] px-3 py-2.5 transition-colors hover:bg-[#e6ebef]"
      >
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedJobId(job.id)}
            className="flex min-w-0 flex-wrap items-center gap-1.5 text-left focus:outline-none"
          >
            <span className={`h-2.5 w-2.5 shrink-0 ${tickCls}`} aria-hidden="true" />
            <span className="tabular-nums text-[12px] font-semibold text-[#182a3d]">
              {job.jobNumber}
            </span>
            <span className="tabular-nums text-[12px] font-semibold text-[#182a3d]">
              {formatTimeRange(
                job.scheduledStartAt,
                job.scheduledEndAt,
                company.timezone
              )}
            </span>
            {!overdue && !hasConflict ? <PriorityBadge priority={job.priority} /> : null}
            {overdue ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#9a3412]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#c2410c]" aria-hidden="true" />
                Overdue
              </span>
            ) : null}
            {hasConflict ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#9a3412]">
                <AlertTriangle className="h-2.5 w-2.5 text-[#c2410c]" />
                Overlap
              </span>
            ) : null}
          </button>
          <JobStatusBadge status={job.status} />
        </div>

        <button
          type="button"
          onClick={() => setSelectedJobId(job.id)}
          className="mt-1 block w-full text-left"
        >
          <h3 className="truncate text-[14px] font-semibold leading-snug text-[#182a3d]">
            {job.title}
          </h3>
        </button>

        <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-[#55687a]">
          <button
            type="button"
            onClick={() => setSelectedJobId(job.id)}
            title={`${job.customer.name} - ${job.serviceAddress}`}
            className="min-w-0 flex-1 truncate text-left hover:text-[#182a3d]"
          >
            <span className="font-medium text-[#182a3d]">{job.customer.name}</span>
            <span className="text-[#b9c6d1]"> · </span>
            <span>{formatSuburbAddress(job.serviceAddress)}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {job.notes.length > 0 ? (
              <span
                className="tabular-nums inline-flex items-center gap-0.5 text-[11px] text-[#55687a]"
                title={`${job.notes.length} note(s)`}
              >
                <MessageSquare className="h-3 w-3" />
                {job.notes.length}
              </span>
            ) : null}
            {quick ? (
              <ProgressButton
                type="button"
                busy={transitioningId === job.id}
                disabled={transitioningId === job.id}
                onClick={() => handleQuickTransition(job, quick.toStatus)}
                fillClassName="bg-[#e6ebef]"
                className={`rounded-md px-2 py-1 text-[12px] font-medium transition ${
                  transitioningId === job.id
                    ? "bg-[#55687a] text-[#182a3d]"
                    : "bg-[#e6ebef] text-[#182a3d] hover:bg-[#d7dfe6] disabled:opacity-50"
                }`}
              >
                {quick.label}
              </ProgressButton>
            ) : (
              <button
                type="button"
                onClick={() => setSelectedJobId(job.id)}
                className="rounded-md px-2 py-1 text-[12px] font-medium text-[#55687a] hover:bg-[#e6ebef] hover:text-[#182a3d]"
              >
                Inspect
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  function getTechWorkload(techId: string) {
    const techJobs = filteredJobs.filter((j) => j.technicianId === techId);
    const activeCount = techJobs.filter((j) => j.status !== "COMPLETED").length;
    let totalMinutes = 0;
    for (const job of techJobs) {
      const start = new Date(job.scheduledStartAt).getTime();
      const end = new Date(job.scheduledEndAt).getTime();
      if (end > start) {
        totalMinutes += (end - start) / 60_000;
      }
    }
    const bookedHours = totalMinutes / 60;
    const capacityHours = 8;
    const fillPct = Math.min(100, Math.round((bookedHours / capacityHours) * 100));
    const overbooked = bookedHours > capacityHours;

    return {
      techJobs,
      activeCount,
      bookedHours,
      fillPct,
      overbooked,
    };
  }


  return (
    <div className="space-y-4 text-[13px]">
      <section className="bg-[#fbfcfd] px-4 py-5 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className="text-[24px] font-semibold leading-tight text-[#182a3d]">
              {formatDateHeading(dateStr, company.timezone)}
            </h1>
            <p className="tabular-nums mt-1.5 text-[13px] text-[#55687a]">
              {jobs.length} jobs · {statusCounts.active} open ·{" "}
              {statusCounts.counts.COMPLETED} done
              {statusCounts.overdue > 0 ? (
                <>
                  {" · "}
                  <Link
                    href="/reports"
                    className="font-medium text-[#9a3412] underline-offset-2 hover:underline"
                  >
                    {statusCounts.overdue} overdue
                  </Link>
                </>
              ) : null}
            </p>
            {company.isDemo ? (
              <p className="mt-1 text-[12px] text-[#71859a]">
                Demo data. Alder Creek Plumbing &amp; HVAC is fictional.{" "}
                <Link
                  href="/tech"
                  className="font-medium text-[#55687a] underline-offset-2 hover:text-[#182a3d] hover:underline"
                >
                  Technician view
                </Link>
              </p>
            ) : null}
          </div>

          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="flex items-center gap-4">
              <LiveIndicator
                state={connectionState}
                lastUpdatedLabel={formatTime(lastUpdatedAt, company.timezone)}
              />
              <button
                type="button"
                onClick={() => setNewJobOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#182a3d] px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#22394f]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New job
              </button>
            </div>
            <div className="flex items-center gap-1 text-[13px]">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="rounded-md p-1.5 text-[#55687a] hover:bg-[#e6ebef] hover:text-[#182a3d]"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDateStr(getTodayDateStr(company.timezone))}
                className="rounded-md px-2 py-1.5 font-medium text-[#182a3d] hover:bg-[#e6ebef]"
              >
                Today
              </button>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                aria-label="Select dispatch date"
                className="tabular-nums rounded-md bg-transparent px-1 py-1.5 text-[13px] text-[#182a3d] outline-none hover:bg-[#e6ebef] focus:bg-[#e6ebef]"
              />
              <button
                type="button"
                onClick={() => shiftDate(1)}
                className="rounded-md p-1.5 text-[#55687a] hover:bg-[#e6ebef] hover:text-[#182a3d]"
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-[#d7dfe6] pt-4">
          <StatusFilterTabs
            options={statusFilterOptions}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#71859a]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jobs"
              aria-label="Filter jobs by job number, customer or address"
              className="w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] py-2 pl-8 pr-2.5 text-[13px] text-[#182a3d] outline-none placeholder:text-[#71859a] focus:border-[#182a3d]"
            />
          </div>
        </div>
      </section>

      {actionError ? (
        <div
          className="border border-[#c2410c] bg-[#fbfcfd] px-3.5 py-2 text-[12px] font-semibold text-[#9a3412]"
          role="alert"
        >
          {actionError}
        </div>
      ) : null}

      {attentionJobs.length > 0 ? (
        <section className="bg-[#fbfcfd]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d7dfe6] px-3.5 py-2.5 text-[#182a3d]">
            <div className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#c2410c]" aria-hidden="true" />
              <span className="text-[13px] font-semibold text-[#182a3d]">
                Needs attention
              </span>
              <span className="text-[12px] font-medium text-[#55687a]">
                {overdueJobs.length} overdue · {unassignedJobs.length} unassigned
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#55687a]">
              Select a row to assign or update status
            </span>
          </div>

          <div className="divide-y divide-[#d7dfe6]">
            {attentionJobs.map(({ job, overdue, unassigned }, attentionIndex) => {
              const quick = getQuickNextAction(job.status);
              return (
                <div
                  key={job.id}
                  className="flex flex-col gap-y-2 px-3 py-3 transition-colors hover:bg-[#e6ebef] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:py-2"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedJobId(job.id)}
                    className="flex w-full min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-left lg:flex-nowrap"
                  >
                    <span className="tabular-nums shrink-0 whitespace-nowrap text-[12px] font-semibold text-[#182a3d]">
                      {job.jobNumber}
                    </span>
                    <span className="tabular-nums shrink-0 whitespace-nowrap text-[11px] text-[#55687a]">
                      {formatTimeRange(
                        job.scheduledStartAt,
                        job.scheduledEndAt,
                        company.timezone
                      )}
                    </span>
                    {unassigned ? (
                      <span className="text-[12px] font-medium text-[#55687a]">
                        Unassigned
                      </span>
                    ) : null}
                    {overdue ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#9a3412]">
                        Overdue
                      </span>
                    ) : null}
                    {!overdue ? <PriorityBadge priority={job.priority} /> : null}
                    <span className="min-w-0 max-w-[340px] truncate text-[13px] font-semibold text-[#182a3d]">
                      {job.title}
                    </span>
                    <span className="min-w-0 max-w-[320px] truncate text-[12px] text-[#55687a]">
                      {job.customer.name} · {formatSuburbAddress(job.serviceAddress)}
                    </span>
                  </button>

                  <div className="flex w-full shrink-0 items-center justify-between gap-2 sm:w-auto sm:justify-start">
                    <span className="text-[12px] font-medium text-[#55687a]">
                      {job.technician ? job.technician.name : "No tech"}
                    </span>
                    <JobStatusBadge status={job.status} />
                    {quick && job.technicianId ? (
                      <ProgressButton
                        type="button"
                        busy={transitioningId === job.id}
                        disabled={transitioningId === job.id}
                        onClick={() => handleQuickTransition(job, quick.toStatus)}
                        fillClassName="bg-[#e6ebef]"
                        className={`rounded-md px-2 py-1 text-[12px] font-medium transition ${
                          transitioningId === job.id
                            ? "bg-[#55687a] text-[#182a3d]"
                            : "bg-[#e6ebef] text-[#182a3d] hover:bg-[#d7dfe6] disabled:opacity-50"
                        }`}
                      >
                        {quick.label}
                      </ProgressButton>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedJobId(job.id)}
                        className="rounded-md bg-[#fbfcfd] px-2 py-0.5 text-[11px] font-semibold text-[#182a3d] hover:bg-[#e6ebef] hover:text-[#182a3d]"
                      >
                        Assign
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {activeTechnicians.length > 0 && filteredJobs.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-[#d7dfe6] bg-[#e6ebef] px-3.5 py-2.5 text-[12px] text-[#55687a]">
          <span>
            {jobs.length === 0
              ? `No jobs scheduled for ${dateStr}.`
              : "No jobs match the active status or search filter."}
          </span>
          {statusFilter !== "ALL" || search.trim() ? (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("ALL");
                setSearch("");
              }}
              className="rounded-md bg-[#fbfcfd] px-2.5 py-1 text-[11px] font-semibold text-[#182a3d] hover:bg-[#e6ebef] hover:text-[#182a3d]"
            >
              Reset filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setNewJobOpen(true)}
              className="rounded-md border border-[#182a3d] bg-[#fbfcfd] px-2.5 py-1 text-[11px] font-semibold text-[#182a3d] hover:bg-[#e6ebef] hover:text-[#182a3d]"
            >
              Schedule first job
            </button>
          )}
        </div>
      ) : null}

      {activeTechnicians.length === 0 ? (
        <div className="bg-[#fbfcfd] p-8 text-left">
          <p className="text-[12px] font-medium text-[#55687a]">
            No active lanes
          </p>
          <p className="mt-1 text-[14px] font-semibold text-[#182a3d]">
            No active technicians configured for this board.
          </p>
          <p className="mt-1 text-[13px] text-[#55687a]">
            Add at least one active technician on the Team page to open technician lanes.
          </p>
          <Link
            href="/team"
            className="mt-3 inline-block rounded-md bg-[#e6ebef] px-4 py-2 text-[12px] font-semibold text-[#182a3d] hover:bg-[#e6ebef]"
          >
            Go to Team setup
          </Link>
        </div>
      ) : (
        <>
          <section className="hidden bg-[#fbfcfd] md:block">
            <div className="overflow-x-auto">
              <div
                className="min-w-[860px]"
                style={{
                  display: "grid",
                  gridTemplateColumns: `68px repeat(${activeTechnicians.length}, minmax(215px, 1fr))`,
                }}
              >
                <div className="flex flex-col justify-between border-b border-r border-[#b9c6d1] bg-[#e6ebef] px-2 py-2.5 text-[#182a3d]">
                  <span className="text-[12px] font-semibold text-[#55687a]">
                    Hour
                  </span>
                  <span className="tabular-nums text-[11px] font-semibold text-[#182a3d]">
                    {isViewingToday ? nowDt.toFormat("HH:mm") : dateStr.slice(5)}
                  </span>
                </div>

                {activeTechnicians.map((tech, idx) => {
                  const { techJobs, activeCount, bookedHours, fillPct, overbooked } =
                    getTechWorkload(tech.id);

                  return (
                    <div
                      key={tech.id}
                      className={`border-b border-[#d7dfe6] px-3 py-3 text-[#182a3d] ${
                        idx < activeTechnicians.length - 1 ? "border-r border-r-[#d7dfe6]" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h2 className="truncate text-[15px] font-semibold text-[#182a3d]">
                              {tech.name}
                            </h2>
                            {tech.vanNumber ? (
                              <span className="tabular-nums shrink-0 text-[12px] text-[#55687a]">
                                {tech.vanNumber}
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate text-[11px] font-medium text-[#55687a]">
                            {tech.specialty}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="tabular-nums text-[12px] text-[#55687a]">
                            {activeCount}/{techJobs.length}
                          </span>
                          <Link
                            href={`/tech?techId=${tech.id}`}
                            title={`Open ${tech.name}'s mobile route`}
                            className="rounded-md p-1.5 text-[#55687a] hover:bg-[#e6ebef] hover:text-[#182a3d]"
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      <div className="mt-2">
                        <div className="flex items-center justify-between text-[12px] text-[#55687a]">
                          <span className="text-[12px] font-semibold text-[#55687a]">
                            Booked
                          </span>
                          <span
                            className={`tabular-nums font-semibold ${
                              overbooked ? "text-[#c2410c]" : "text-[#182a3d]"
                            }`}
                          >
                            {bookedHours.toFixed(1)}h / 8.0h
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 w-full bg-[#d7dfe6]">
                          <div
                            className={`h-full ${
                              overbooked ? "bg-[#c2410c]" : "bg-[#182a3d]"
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {timelineConfig.hasPriorDayJobs ? (
                  <>
                    <div className="flex flex-col justify-start border-b border-r border-[#d7dfe6] bg-[#e6ebef] px-2 py-2">
                      <span className="text-[12px] font-semibold text-[#55687a]">
                        Prior
                      </span>
                      <span className="text-[12px] font-medium text-[#55687a]">
                        Carryover
                      </span>
                    </div>
                    {activeTechnicians.map((tech, idx) => {
                      const slotJobs = filteredJobs.filter((job) => {
                        if (job.technicianId !== tech.id) return false;
                        const jobDate = getJobLocalDateTime(
                          job.scheduledStartAt,
                          company.timezone
                        ).toISODate();
                        return Boolean(jobDate && jobDate < dateStr);
                      });
                      return (
                        <div
                          key={`prior-${tech.id}`}
                          className={`border-b border-[#d7dfe6] bg-[#fbfcfd] ${
                            idx < activeTechnicians.length - 1
                              ? "border-r border-r-[#d7dfe6]"
                              : ""
                          }`}
                        >
                          {slotJobs.length === 0 ? (
                            <div className="h-7 bg-[#e6ebef]/35" />
                          ) : (
                            <div className="divide-y divide-[#d7dfe6]">
                              {slotJobs.map((job) => renderJobRow(job))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                ) : null}

                {timelineConfig.hours.map((hour) => {
                  const isNowHour = isViewingToday && nowDt.hour === hour;
                  return (
                    <div key={hour} className="contents">
                      <div
                        className={`flex flex-col justify-between border-b border-r border-[#d7dfe6] px-2 py-2 ${
                          isNowHour
                            ? "bg-[#e6ebef] text-[#182a3d]"
                            : "bg-[#fbfcfd] text-[#55687a]"
                        }`}
                      >
                        <span className="tabular-nums text-[11px] font-semibold">
                          {formatHourTick(hour)}
                        </span>
                        {isNowHour ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9a3412]"><span className="h-1.5 w-1.5 rounded-full bg-[#c2410c]" aria-hidden="true" />
                            Now
                          </span>
                        ) : null}
                      </div>

                      {activeTechnicians.map((tech, idx) => {
                        const slotJobs = filteredJobs.filter((job) => {
                          if (job.technicianId !== tech.id) return false;
                          const startDt = getJobLocalDateTime(
                            job.scheduledStartAt,
                            company.timezone
                          );
                          const jobDate = startDt.toISODate();
                          if (jobDate && jobDate < dateStr) return false;
                          return startDt.hour === hour;
                        });

                        return (
                          <div
                            key={`${hour}-${tech.id}`}
                            className={`border-b border-[#d7dfe6] ${
                              isNowHour
                                ? "bg-[#e6ebef]/60"
                                : hour % 2 === 0
                                  ? "bg-[#fbfcfd]"
                                  : "bg-[#fbfcfd]"
                            } ${
                              idx < activeTechnicians.length - 1
                                ? "border-r border-r-[#d7dfe6]"
                                : ""
                            }`}
                          >
                            {slotJobs.length === 0 ? (
                              <div className="h-7" />
                            ) : (
                              <div className="divide-y divide-[#d7dfe6]">
                                {slotJobs.map((job) => renderJobRow(job))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="space-y-3 md:hidden">
            {activeTechnicians.map((tech) => {
              const { techJobs, activeCount, bookedHours, fillPct, overbooked } =
                getTechWorkload(tech.id);

              return (
                <div
                  key={tech.id}
                  className="bg-[#fbfcfd]"
                >
                  <div className="border-b border-[#d7dfe6] px-3 py-3 text-[#182a3d]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-[15px] font-semibold text-[#182a3d]">
                            {tech.name}
                          </h2>
                          {tech.vanNumber ? (
                            <span className="tabular-nums text-[12px] text-[#55687a]">
                              {tech.vanNumber}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] font-medium text-[#55687a]">{tech.specialty}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="tabular-nums text-[12px] text-[#55687a]">
                          {activeCount}/{techJobs.length}
                        </span>
                        <Link
                          href={`/tech?techId=${tech.id}`}
                          title={`Open ${tech.name}'s mobile route`}
                          className="rounded-md p-1.5 text-[#55687a] hover:bg-[#e6ebef] hover:text-[#182a3d]"
                        >
                          <Smartphone className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1 flex-1 bg-[#d7dfe6]">
                        <div
                          className={`h-full ${
                            overbooked ? "bg-[#c2410c]" : "bg-[#e6ebef]"
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-[12px] font-semibold text-[#55687a]">
                        {bookedHours.toFixed(1)}h
                      </span>
                    </div>
                  </div>

                  {techJobs.length === 0 ? (
                    <div className="px-3 py-3 text-[12px] text-[#55687a]">
                      No matching jobs scheduled for this lane.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#d7dfe6]">
                      {techJobs.map((job) => renderJobRow(job))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </>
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
