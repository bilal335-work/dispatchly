"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { DispatchReportSummary } from "@/lib/dispatch/reports";
import { JOB_STATUSES, STATUS_LABELS } from "@/lib/dispatch/state-machine";
import { formatDurationMinutes, formatTime, formatTimeRange } from "@/lib/format";
import { JobStatusBadge, LiveIndicator, STATUS_BAR_BG } from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";

export function ReportsClient({
  timezone,
  initialReport,
}: {
  timezone: string;
  initialReport: DispatchReportSummary;
}) {
  const [report, setReport] = useState<DispatchReportSummary>(initialReport);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReport = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/reports", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { report: DispatchReportSummary };
      setReport(data.report);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const { connectionState, lastUpdatedAt, markUpdatedNow } = useDispatchRealtime({
    streamUrl: "/api/realtime/board",
    eventName: "dispatch",
    onEvent: fetchReport,
  });

  const completionPct =
    report.totalToday > 0
      ? Math.round((report.completedToday / report.totalToday) * 100)
      : 0;

  const maxAssigned = Math.max(
    1,
    ...report.byTechnician.map((t) => t.assignedToday)
  );

  return (
    <div className="space-y-4 text-[13px]">
      <section className="border border-[#b4c5d4] bg-[#f7fafc]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#b4c5d4] bg-[#e2eaf1] px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Daily Operations Report · {report.dateStr}
            </p>
            <h1 className="font-cond text-[34px] font-bold uppercase leading-none tracking-wide text-[#0d2138]">
              Dispatch &amp; Field Summary
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <LiveIndicator
              state={connectionState}
              lastUpdatedLabel={formatTime(lastUpdatedAt, timezone)}
            />
            <button
              type="button"
              disabled={refreshing}
              onClick={async () => {
                await fetchReport();
                markUpdatedNow();
              }}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#b4c5d4] bg-[#f7fafc] px-3 py-1.5 text-[12px] font-semibold text-[#0d2138] hover:border-[#0d2138] hover:bg-[#e2eaf1] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid divide-y divide-[#b4c5d4] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="flex items-end justify-between gap-4 bg-[#081a30] p-5 text-[#edf3f8] lg:col-span-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9db4ca]">
                Completion Today
              </p>
              <p className="font-mono-num mt-2 text-[12px] text-[#edf3f8]">
                {report.completedToday} of {report.totalToday} scheduled jobs closed
              </p>
              <div className="mt-3 h-1.5 w-44 bg-[#1c3858]">
                <div
                  className="h-full bg-[#14704a]"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono-num block text-5xl font-light leading-none tracking-tight text-[#edf3f8]">
                {completionPct}%
              </span>
              <span className="mt-1 block text-[10px] uppercase tracking-wider text-[#9db4ca]">
                Complete
              </span>
            </div>
          </div>

          <div className="grid divide-y divide-[#b4c5d4] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
            <div className="flex flex-col justify-between p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Avg Time on Site
              </p>
              <div>
                <p className="font-mono-num mt-2 text-2xl font-light text-[#0d2138]">
                  {formatDurationMinutes(report.averageTimeOnSiteMinutes)}
                </p>
                <p className="mt-1 text-[11px] text-[#4d6379]">
                  Arrived to completed
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Overdue Jobs
              </p>
              <div>
                <p
                  className={`font-mono-num mt-2 text-2xl font-light ${
                    report.overdueCount > 0 ? "text-[#d9480f]" : "text-[#0d2138]"
                  }`}
                >
                  {report.overdueCount}
                </p>
                <p className="mt-1 text-[11px] text-[#4d6379]">
                  Past window or unstarted
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                Follow-ups Open
              </p>
              <div>
                <p
                  className={`font-mono-num mt-2 text-2xl font-light ${
                    report.byStatus.NEEDS_FOLLOW_UP > 0
                      ? "text-[#d9480f]"
                      : "text-[#0d2138]"
                  }`}
                >
                  {report.byStatus.NEEDS_FOLLOW_UP}
                </p>
                <p className="mt-1 text-[11px] text-[#4d6379]">
                  Flagged for return visit
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-[#b4c5d4] border-t border-[#b4c5d4] bg-[#e2eaf1] sm:grid-cols-5 sm:divide-y-0">
          {JOB_STATUSES.map((status) => {
            const tickCls = STATUS_BAR_BG[status] ?? "bg-[#4d6379]";
            return (
              <div
                key={status}
                className="flex items-center justify-between px-3.5 py-2.5"
              >
                <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#4d6379]">
                  <span className={`h-2.5 w-2.5 shrink-0 ${tickCls}`} aria-hidden="true" />
                  {STATUS_LABELS[status]}
                </span>
                <span className="font-mono-num text-[16px] font-semibold text-[#0d2138]">
                  {report.byStatus[status]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border border-[#b4c5d4] bg-[#f7fafc]">
        <div className="flex items-center justify-between border-b border-[#b4c5d4] bg-[#e2eaf1] px-4 py-2.5">
          <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#0d2138]">
            Overdue Jobs ({report.overdueJobs.length})
          </h2>
          <span className="font-mono-num text-[11px] text-[#4d6379]">
            Select a job number to open it on the board
          </span>
        </div>

        {report.overdueJobs.length === 0 ? (
          <p className="px-4 py-3 text-[13px] text-[#4d6379]">
            No overdue jobs right now.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#7f9ab0] bg-[#e2eaf1] text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
                <tr className="h-9">
                  <th className="px-4 py-2">Job</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">Technician</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Window</th>
                  <th className="px-4 py-2 text-right">Overdue by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#b4c5d4]">
                {report.overdueJobs.map((item) => (
                  <tr key={item.id} className="h-10 hover:bg-[#e2eaf1]">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/board?jobId=${item.id}`}
                          className="font-mono-num shrink-0 font-bold text-[#0d2138] underline decoration-[#7f9ab0] underline-offset-2 hover:text-[#b93c0b]"
                        >
                          {item.jobNumber}
                        </Link>
                        <span className="truncate text-[13px] text-[#0d2138]">
                          {item.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-[12px] text-[#0d2138]">
                      {item.customerName}
                    </td>
                    <td className="px-4 py-2 text-[12px] text-[#4d6379]">
                      {item.technicianName ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-2">
                      <JobStatusBadge status={item.status} />
                    </td>
                    <td className="font-mono-num px-4 py-2 text-[12px] text-[#4d6379]">
                      {formatTimeRange(
                        item.scheduledStartAt,
                        item.scheduledEndAt,
                        timezone
                      )}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right text-[12px] font-bold text-[#d9480f]">
                      {formatDurationMinutes(item.overdueMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="border border-[#b4c5d4] bg-[#f7fafc]">
        <div className="flex items-center justify-between border-b border-[#b4c5d4] bg-[#e2eaf1] px-4 py-2.5">
          <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#0d2138]">
            Technician Workload &amp; Breakdown
          </h2>
          <span className="font-mono-num text-[11px] text-[#4d6379]">
            Bars scaled to peak assigned count ({maxAssigned})
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#7f9ab0] bg-[#e2eaf1] text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              <tr className="h-9">
                <th className="px-4 py-2">Technician</th>
                <th className="px-4 py-2">Van</th>
                <th className="w-48 px-4 py-2">Workload</th>
                <th className="px-4 py-2 text-right">Assigned</th>
                <th className="px-4 py-2 text-right">In progress</th>
                <th className="px-4 py-2 text-right">Completed</th>
                <th className="px-4 py-2 text-right">Follow-up</th>
                <th className="px-4 py-2 text-right">Avg on site</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#b4c5d4]">
              {report.byTechnician.map((row) => {
                const totalWidth = Math.round((row.assignedToday / maxAssigned) * 100);
                const completedShare =
                  row.assignedToday > 0
                    ? Math.round((row.completedToday / row.assignedToday) * 100)
                    : 0;
                const activeShare =
                  row.assignedToday > 0
                    ? Math.round((row.inProgress / row.assignedToday) * 100)
                    : 0;

                return (
                  <tr key={row.technicianId} className="h-10 hover:bg-[#e2eaf1]">
                    <td className="px-4 py-2">
                      <div className="font-semibold text-[#0d2138]">{row.name}</div>
                      <div className="text-[11px] text-[#4d6379]">
                        {row.specialty}
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-2 text-[12px] text-[#4d6379]">
                      {row.vanNumber || "-"}
                    </td>
                    <td className="px-4 py-2">
                      <div className="h-2.5 w-full border border-[#b4c5d4] bg-[#e2eaf1]">
                        <div
                          className="flex h-full bg-[#4d6379]"
                          style={{ width: `${totalWidth}%` }}
                        >
                          <span
                            className="h-full bg-[#14704a]"
                            style={{ width: `${completedShare}%` }}
                          />
                          <span
                            className="h-full bg-[#175f9e]"
                            style={{ width: `${activeShare}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right font-semibold text-[#0d2138]">
                      {row.assignedToday}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right text-[#175f9e]">
                      {row.inProgress}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right font-semibold text-[#14704a]">
                      {row.completedToday}
                    </td>
                    <td
                      className={`font-mono-num px-4 py-2 text-right ${
                        row.needsFollowUp > 0
                          ? "font-semibold text-[#d9480f]"
                          : "text-[#4d6379]"
                      }`}
                    >
                      {row.needsFollowUp}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right text-[12px] text-[#4d6379]">
                      {formatDurationMinutes(row.avgOnSiteMinutes)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
