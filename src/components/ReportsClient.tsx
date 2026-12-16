"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { DispatchReportSummary } from "@/lib/dispatch/reports";
import { JOB_STATUSES, STATUS_LABELS } from "@/lib/dispatch/state-machine";
import { formatDurationMinutes, formatTime, formatTimeRange } from "@/lib/format";
import { JobStatusBadge, LiveIndicator } from "@/components/StatusBadge";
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
      <section className="bg-[#fbfcfd] px-4 py-5 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <h1 className="text-[24px] font-semibold leading-tight text-[#182a3d]">
              Today&apos;s report
            </h1>
            <p className="tabular-nums mt-1.5 text-[13px] text-[#55687a]">
              {report.dateStr} · {report.completedToday} of {report.totalToday}{" "}
              jobs done ({completionPct}%)
              {report.overdueCount > 0 ? (
                <span className="text-[#9a3412]">
                  {" · "}
                  {report.overdueCount} overdue
                </span>
              ) : null}
              {report.byStatus.NEEDS_FOLLOW_UP > 0
                ? ` · ${report.byStatus.NEEDS_FOLLOW_UP} follow-ups open`
                : ""}
            </p>
            <p className="tabular-nums mt-1 text-[13px] text-[#55687a]">
              Average time on site{" "}
              {formatDurationMinutes(report.averageTimeOnSiteMinutes)}
            </p>
          </div>
          <div className="flex items-center gap-4">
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
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[13px] font-medium text-[#182a3d] hover:bg-[#e6ebef] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>
        <p className="tabular-nums mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#d7dfe6] pt-3 text-[13px] text-[#55687a]">
          {JOB_STATUSES.map((status) => (
            <span key={status}>
              {STATUS_LABELS[status]}{" "}
              <span className="font-medium text-[#182a3d]">
                {report.byStatus[status]}
              </span>
            </span>
          ))}
        </p>
      </section>

      <section className="bg-[#fbfcfd]">
        <div className="flex items-center justify-between border-b border-[#d7dfe6] px-4 py-2.5">
          <h2 className="text-[12px] font-semibold text-[#182a3d]">
            Overdue jobs ({report.overdueJobs.length})
          </h2>
          <span className="tabular-nums text-[11px] text-[#55687a]">
            Select a job number to open it on the board
          </span>
        </div>

        {report.overdueJobs.length === 0 ? (
          <p className="px-4 py-3 text-[13px] text-[#55687a]">
            No overdue jobs right now.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#d7dfe6] text-[12px] font-medium text-[#55687a]">
                <tr className="h-9">
                  <th className="px-4 py-2">Job</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">Technician</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Window</th>
                  <th className="px-4 py-2 text-right">Overdue by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d7dfe6]">
                {report.overdueJobs.map((item) => (
                  <tr key={item.id} className="h-10 hover:bg-[#e6ebef]">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/board?jobId=${item.id}`}
                          className="tabular-nums shrink-0 font-semibold text-[#182a3d] underline decoration-[#b9c6d1] underline-offset-2 hover:text-[#9a3412]"
                        >
                          {item.jobNumber}
                        </Link>
                        <span className="truncate text-[13px] text-[#182a3d]">
                          {item.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-[12px] text-[#182a3d]">
                      {item.customerName}
                    </td>
                    <td className="px-4 py-2 text-[12px] text-[#55687a]">
                      {item.technicianName ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-2">
                      <JobStatusBadge status={item.status} />
                    </td>
                    <td className="tabular-nums px-4 py-2 text-[12px] text-[#55687a]">
                      {formatTimeRange(
                        item.scheduledStartAt,
                        item.scheduledEndAt,
                        timezone
                      )}
                    </td>
                    <td className="tabular-nums px-4 py-2 text-right text-[12px] font-semibold text-[#c2410c]">
                      {formatDurationMinutes(item.overdueMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="bg-[#fbfcfd]">
        <div className="flex items-center justify-between border-b border-[#d7dfe6] px-4 py-2.5">
          <h2 className="text-[12px] font-semibold text-[#182a3d]">
            Technician workload
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#d7dfe6] text-[12px] font-medium text-[#55687a]">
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
            <tbody className="divide-y divide-[#d7dfe6]">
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
                  <tr key={row.technicianId} className="h-10 hover:bg-[#e6ebef]">
                    <td className="px-4 py-2">
                      <div className="font-semibold text-[#182a3d]">{row.name}</div>
                      <div className="text-[11px] text-[#55687a]">
                        {row.specialty}
                      </div>
                    </td>
                    <td className="tabular-nums px-4 py-2 text-[12px] text-[#55687a]">
                      {row.vanNumber || "-"}
                    </td>
                    <td className="px-4 py-2">
                      <div className="h-1 w-full bg-[#e6ebef]">
                        <div
                          className="flex h-full bg-[#55687a]"
                          style={{ width: `${totalWidth}%` }}
                        >
                          <span
                            className="h-full bg-[#2f7a52]"
                            style={{ width: `${completedShare}%` }}
                          />
                          <span
                            className="h-full bg-[#55687a]"
                            style={{ width: `${activeShare}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="tabular-nums px-4 py-2 text-right font-semibold text-[#182a3d]">
                      {row.assignedToday}
                    </td>
                    <td className="tabular-nums px-4 py-2 text-right text-[#55687a]">
                      {row.inProgress}
                    </td>
                    <td className="tabular-nums px-4 py-2 text-right font-semibold text-[#2f7a52]">
                      {row.completedToday}
                    </td>
                    <td
                      className={`tabular-nums px-4 py-2 text-right ${
                        row.needsFollowUp > 0
                          ? "font-semibold text-[#c2410c]"
                          : "text-[#55687a]"
                      }`}
                    >
                      {row.needsFollowUp}
                    </td>
                    <td className="tabular-nums px-4 py-2 text-right text-[12px] text-[#55687a]">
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
