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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
        <div>
          <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#525b56]">
            Daily Operations Report · {report.dateStr}
          </p>
          <h1 className="text-xl font-bold text-[#161b18]">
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
            className="inline-flex items-center gap-1.5 rounded border border-[#d4d9d2] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#161b18] hover:bg-[#eaede9] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#525b56]">
            Jobs Completed Today
          </p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-[#166534]">
            {report.completedToday}
          </p>
          <p className="mt-1 text-xs text-[#525b56]">
            Out of {report.totalToday} scheduled today
          </p>
        </div>

        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#525b56]">
            Average Time on Site
          </p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-[#161b18]">
            {formatDurationMinutes(report.averageTimeOnSiteMinutes)}
          </p>
          <p className="mt-1 text-xs text-[#525b56]">
            Arrived to completed duration
          </p>
        </div>

        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#525b56]">
            Overdue Jobs
          </p>
          <p
            className={`font-mono-num mt-2 text-3xl font-bold ${
              report.overdueCount > 0 ? "text-red-700" : "text-[#161b18]"
            }`}
          >
            {report.overdueCount}
          </p>
          <p className="mt-1 text-xs text-[#525b56]">
            Past window or unstarted past start
          </p>
        </div>

        <div className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#525b56]">
            Follow-ups Open
          </p>
          <p className="font-mono-num mt-2 text-3xl font-bold text-[#9f390d]">
            {report.byStatus.NEEDS_FOLLOW_UP}
          </p>
          <p className="mt-1 text-xs text-[#525b56]">
            Flagged today for return visit
          </p>
        </div>
      </section>

      <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-4">
        <h2 className="text-sm font-bold text-[#161b18]">Today&apos;s Status Breakdown</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {JOB_STATUSES.map((status) => (
            <div
              key={status}
              className="rounded border border-[#d4d9d2] bg-[#f4f5f3] p-3"
            >
              <p className="text-xs font-medium text-[#525b56]">
                {STATUS_LABELS[status]}
              </p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[#161b18]">
                {report.byStatus[status]}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff]">
        <div className="border-b border-[#d4d9d2] px-4 py-3">
          <h2 className="text-sm font-bold text-[#161b18]">
            Overdue Jobs ({report.overdueJobs.length})
          </h2>
        </div>

        {report.overdueJobs.length === 0 ? (
          <p className="p-4 text-sm text-[#525b56]">
            No overdue jobs right now.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#d4d9d2] bg-[#eaede9] text-xs font-semibold uppercase tracking-wide text-[#525b56]">
                <tr>
                  <th className="px-4 py-2.5">Job</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Technician</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Window</th>
                  <th className="px-4 py-2.5 text-right">Overdue by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d4d9d2]">
                {report.overdueJobs.map((item) => (
                  <tr key={item.id} className="hover:bg-[#f4f5f3]">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/board?jobId=${item.id}`}
                        className="font-mono-num font-semibold text-[#c24914] hover:underline"
                      >
                        {item.jobNumber}
                      </Link>
                      <div className="text-xs text-[#161b18]">{item.title}</div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#161b18]">
                      {item.customerName}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#525b56]">
                      {item.technicianName ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-2.5">
                      <JobStatusBadge status={item.status} />
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-xs text-[#525b56]">
                      {formatTimeRange(
                        item.scheduledStartAt,
                        item.scheduledEndAt,
                        timezone
                      )}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-right text-xs font-bold text-red-700">
                      {formatDurationMinutes(item.overdueMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff]">
        <div className="border-b border-[#d4d9d2] px-4 py-3">
          <h2 className="text-sm font-bold text-[#161b18]">Technician Breakdown</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#d4d9d2] bg-[#eaede9] text-xs font-semibold uppercase tracking-wide text-[#525b56]">
              <tr>
                <th className="px-4 py-2.5">Technician</th>
                <th className="px-4 py-2.5">Van</th>
                <th className="px-4 py-2.5 text-right">Assigned</th>
                <th className="px-4 py-2.5 text-right">In progress</th>
                <th className="px-4 py-2.5 text-right">Completed</th>
                <th className="px-4 py-2.5 text-right">Follow-up</th>
                <th className="px-4 py-2.5 text-right">Avg on site</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d4d9d2]">
              {report.byTechnician.map((row) => (
                <tr key={row.technicianId} className="hover:bg-[#f4f5f3]">
                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-[#161b18]">{row.name}</div>
                    <div className="text-xs text-[#525b56]">{row.specialty}</div>
                  </td>
                  <td className="font-mono-num px-4 py-2.5 text-xs text-[#525b56]">
                    {row.vanNumber || "-"}
                  </td>
                  <td className="font-mono-num px-4 py-2.5 text-right font-semibold">
                    {row.assignedToday}
                  </td>
                  <td className="font-mono-num px-4 py-2.5 text-right">
                    {row.inProgress}
                  </td>
                  <td className="font-mono-num px-4 py-2.5 text-right font-semibold text-[#166534]">
                    {row.completedToday}
                  </td>
                  <td className="font-mono-num px-4 py-2.5 text-right">
                    {row.needsFollowUp}
                  </td>
                  <td className="font-mono-num px-4 py-2.5 text-right text-xs text-[#525b56]">
                    {formatDurationMinutes(row.avgOnSiteMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
