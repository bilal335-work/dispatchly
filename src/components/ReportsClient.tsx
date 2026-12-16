"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { DispatchReportSummary } from "@/lib/dispatch/reports";
import { JOB_STATUSES, STATUS_LABELS } from "@/lib/dispatch/state-machine";
import { formatDurationMinutes, formatTime, formatTimeRange } from "@/lib/format";
import { JobStatusBadge, LiveIndicator, STATUS_TICK_COLORS } from "@/components/StatusBadge";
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
      <section className="border border-[#c6ccd3] bg-[#ffffff]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c6ccd3] bg-[#eef0f3] px-4 py-3">
          <div>
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Daily Operations Report · {report.dateStr}
            </p>
            <h1 className="text-[18px] font-bold text-[#1a222c]">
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
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-1.5 text-[12px] font-semibold text-[#1a222c] hover:border-[#1a222c] hover:bg-[#eef0f3] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid divide-y divide-[#c6ccd3] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="flex items-end justify-between gap-4 bg-[#161d25] p-5 text-[#eef1f4] lg:col-span-5">
            <div>
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#93a1af]">
                Completion Today
              </p>
              <p className="font-mono-num mt-2 text-[12px] text-[#eef1f4]">
                {report.completedToday} of {report.totalToday} scheduled jobs closed
              </p>
              <div className="mt-3 h-1.5 w-44 bg-[#2e3a48]">
                <div
                  className="h-full bg-[#1e7a4f]"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
            <div className="text-right">
              <span className="font-mono-num block text-5xl font-light leading-none tracking-tight text-[#eef1f4]">
                {completionPct}%
              </span>
              <span className="font-mono-num mt-1 block text-[10px] uppercase tracking-wider text-[#93a1af]">
                Complete
              </span>
            </div>
          </div>

          <div className="grid divide-y divide-[#c6ccd3] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
            <div className="flex flex-col justify-between p-4">
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Avg Time on Site
              </p>
              <div>
                <p className="font-mono-num mt-2 text-2xl font-light text-[#1a222c]">
                  {formatDurationMinutes(report.averageTimeOnSiteMinutes)}
                </p>
                <p className="mt-1 text-[11px] text-[#5a6572]">
                  Arrived to completed
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4">
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Overdue Jobs
              </p>
              <div>
                <p
                  className={`font-mono-num mt-2 text-2xl font-light ${
                    report.overdueCount > 0 ? "text-[#d94f16]" : "text-[#1a222c]"
                  }`}
                >
                  {report.overdueCount}
                </p>
                <p className="mt-1 text-[11px] text-[#5a6572]">
                  Past window or unstarted
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4">
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                Follow-ups Open
              </p>
              <div>
                <p
                  className={`font-mono-num mt-2 text-2xl font-light ${
                    report.byStatus.NEEDS_FOLLOW_UP > 0
                      ? "text-[#d94f16]"
                      : "text-[#1a222c]"
                  }`}
                >
                  {report.byStatus.NEEDS_FOLLOW_UP}
                </p>
                <p className="mt-1 text-[11px] text-[#5a6572]">
                  Flagged for return visit
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-[#c6ccd3] border-t border-[#c6ccd3] bg-[#eef0f3] sm:grid-cols-5 sm:divide-y-0">
          {JOB_STATUSES.map((status) => {
            const tickCls = STATUS_TICK_COLORS[status] ?? "border-l-[#5a6572]";
            return (
              <div
                key={status}
                className={`flex items-center justify-between border-l-[3px] ${tickCls} px-3.5 py-2.5`}
              >
                <span className="font-mono-num text-[11px] font-medium uppercase tracking-wider text-[#5a6572]">
                  {STATUS_LABELS[status]}
                </span>
                <span className="font-mono-num text-[16px] font-semibold text-[#1a222c]">
                  {report.byStatus[status]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border border-[#c6ccd3] bg-[#ffffff]">
        <div className="flex items-center justify-between border-b border-[#c6ccd3] border-l-4 border-l-[#d94f16] bg-[#eef0f3] px-4 py-2.5">
          <h2 className="font-mono-num text-[12px] font-bold uppercase tracking-wider text-[#1a222c]">
            Overdue Jobs ({report.overdueJobs.length})
          </h2>
          <span className="font-mono-num text-[11px] text-[#5a6572]">
            Click job # to inspect on board
          </span>
        </div>

        {report.overdueJobs.length === 0 ? (
          <p className="px-4 py-3 text-[13px] text-[#5a6572]">
            No overdue jobs right now.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#aeb6c0] bg-[#eef0f3] font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                <tr className="h-9">
                  <th className="px-4 py-2">Job</th>
                  <th className="px-4 py-2">Customer</th>
                  <th className="px-4 py-2">Technician</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Window</th>
                  <th className="px-4 py-2 text-right">Overdue by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c6ccd3]">
                {report.overdueJobs.map((item) => (
                  <tr key={item.id} className="h-10 hover:bg-[#eef0f3]">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/board?jobId=${item.id}`}
                          className="font-mono-num shrink-0 font-semibold text-[#d94f16] hover:underline"
                        >
                          {item.jobNumber}
                        </Link>
                        <span className="truncate text-[13px] text-[#1a222c]">
                          {item.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-[12px] text-[#1a222c]">
                      {item.customerName}
                    </td>
                    <td className="px-4 py-2 text-[12px] text-[#5a6572]">
                      {item.technicianName ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-2">
                      <JobStatusBadge status={item.status} />
                    </td>
                    <td className="font-mono-num px-4 py-2 text-[12px] text-[#5a6572]">
                      {formatTimeRange(
                        item.scheduledStartAt,
                        item.scheduledEndAt,
                        timezone
                      )}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right text-[12px] font-bold text-[#d94f16]">
                      {formatDurationMinutes(item.overdueMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="border border-[#c6ccd3] bg-[#ffffff]">
        <div className="flex items-center justify-between border-b border-[#c6ccd3] bg-[#eef0f3] px-4 py-2.5">
          <h2 className="font-mono-num text-[12px] font-bold uppercase tracking-wider text-[#1a222c]">
            Technician Workload &amp; Breakdown
          </h2>
          <span className="font-mono-num text-[11px] text-[#5a6572]">
            Bars scaled to peak assigned count ({maxAssigned})
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#aeb6c0] bg-[#eef0f3] font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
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
            <tbody className="divide-y divide-[#c6ccd3]">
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
                  <tr key={row.technicianId} className="h-10 hover:bg-[#eef0f3]">
                    <td className="px-4 py-2">
                      <div className="font-semibold text-[#1a222c]">{row.name}</div>
                      <div className="text-[11px] text-[#5a6572]">
                        {row.specialty}
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-2 text-[12px] text-[#5a6572]">
                      {row.vanNumber || "-"}
                    </td>
                    <td className="px-4 py-2">
                      <div className="h-2.5 w-full border border-[#c6ccd3] bg-[#eef0f3]">
                        <div
                          className="flex h-full bg-[#5a6572]"
                          style={{ width: `${totalWidth}%` }}
                        >
                          <span
                            className="h-full bg-[#1e7a4f]"
                            style={{ width: `${completedShare}%` }}
                          />
                          <span
                            className="h-full bg-[#2563a8]"
                            style={{ width: `${activeShare}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right font-semibold text-[#1a222c]">
                      {row.assignedToday}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right text-[#2563a8]">
                      {row.inProgress}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right font-semibold text-[#1e7a4f]">
                      {row.completedToday}
                    </td>
                    <td
                      className={`font-mono-num px-4 py-2 text-right ${
                        row.needsFollowUp > 0
                          ? "font-semibold text-[#d94f16]"
                          : "text-[#5a6572]"
                      }`}
                    >
                      {row.needsFollowUp}
                    </td>
                    <td className="font-mono-num px-4 py-2 text-right text-[12px] text-[#5a6572]">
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
