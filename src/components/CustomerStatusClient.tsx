"use client";

import { useCallback, useState } from "react";
import { CheckCircle2, Clock, MapPin, Phone, Truck, Wrench } from "lucide-react";
import type { PublicCustomerJobView } from "@/lib/dispatch/customer-link";
import { formatTime, formatTimeRange } from "@/lib/format";
import { JobStatusBadge, LiveIndicator } from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";

const PROGRESS_STEPS = [
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "EN_ROUTE", label: "En route" },
  { key: "ON_SITE", label: "On site" },
  { key: "COMPLETED", label: "Completed" },
] as const;

function getStepIndex(status: string): number {
  switch (status) {
    case "SCHEDULED":
      return 0;
    case "EN_ROUTE":
      return 1;
    case "ON_SITE":
      return 2;
    case "COMPLETED":
      return 3;
    default:
      return -1;
  }
}

export function CustomerStatusClient({
  token,
  initialJob,
}: {
  token: string;
  initialJob: PublicCustomerJobView;
}) {
  const [job, setJob] = useState<PublicCustomerJobView>(initialJob);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/status/${token}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { job: PublicCustomerJobView };
      setJob(data.job);
    } catch {
      // Keep current view on transient fetch failure
    }
  }, [token]);

  const { connectionState, lastUpdatedAt } = useDispatchRealtime({
    streamUrl: `/api/realtime/status/${token}`,
    eventName: "status",
    onEvent: refreshStatus,
  });

  const stepIndex = getStepIndex(job.status);
  const tz = job.company.timezone;

  return (
    <div className="min-h-screen bg-[#f4f5f3] px-4 py-8 text-[#161b18]">
      <div className="mx-auto max-w-lg space-y-4">
        <header className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#c24914]">
                Service Status Link
              </p>
              <h1 className="text-lg font-bold text-[#161b18]">
                {job.company.name}
              </h1>
            </div>
            <LiveIndicator
              state={connectionState}
              lastUpdatedLabel={formatTime(lastUpdatedAt, tz)}
            />
          </div>
          {job.company.phone ? (
            <p className="mt-2 text-xs text-[#525b56]">
              Dispatch desk:{" "}
              <a
                href={`tel:${job.company.phone}`}
                className="font-semibold text-[#161b18] hover:underline"
              >
                {job.company.phone}
              </a>
            </p>
          ) : null}
        </header>

        <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-xs font-bold text-[#525b56]">
              {job.jobNumber} · {job.tradeType}
            </span>
            <JobStatusBadge status={job.status} />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#161b18]">{job.title}</h2>

          <p className="mt-2 flex items-start gap-2 text-sm text-[#525b56]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{job.serviceAddress}</span>
          </p>

          <div className="mt-4 rounded border border-[#d4d9d2] bg-[#f4f5f3] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#525b56]">
              Arrival ETA Window
            </p>
            <p className="font-mono-num mt-1 flex items-center gap-2 text-lg font-bold text-[#161b18]">
              <Clock className="h-4 w-4 text-[#c24914]" />
              {job.etaWindowStart && job.etaWindowEnd
                ? formatTimeRange(job.etaWindowStart, job.etaWindowEnd, tz)
                : formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)}
            </p>
            <p className="font-mono-num mt-1 text-xs text-[#525b56]">
              Scheduled window:{" "}
              {formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)} (
              {tz})
            </p>
          </div>

          {job.status === "NEEDS_FOLLOW_UP" ? (
            <div className="mt-4 rounded border border-red-300 bg-red-50 p-3.5 text-sm text-red-900">
              <p className="font-semibold">Follow-up visit required</p>
              <p className="mt-1 text-xs">
                Our technician noted that a follow-up visit or part order is needed.
                Call {job.company.phone || "the dispatch desk"} if you need to
                reschedule immediately.
              </p>
            </div>
          ) : (
            <ol className="mt-5 grid grid-cols-4 gap-2" aria-label="Job progress">
              {PROGRESS_STEPS.map((step, idx) => {
                const done = stepIndex >= idx;
                const current = stepIndex === idx;
                return (
                  <li
                    key={step.key}
                    className={`rounded border px-2 py-2.5 text-center ${
                      current
                        ? "border-[#161b18] bg-[#161b18] text-[#ffffff]"
                        : done
                          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                          : "border-[#d4d9d2] bg-[#f4f5f3] text-[#525b56]"
                    }`}
                  >
                    <CheckCircle2 className="mx-auto h-4 w-4" />
                    <p className="mt-1 text-[11px] font-semibold">{step.label}</p>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-[#eaede9] pt-4 text-xs">
            <div>
              <dt className="text-[#525b56]">En route</dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#161b18]">
                {job.enRouteAt ? formatTime(job.enRouteAt, tz) : "Pending"}
              </dd>
            </div>
            <div>
              <dt className="text-[#525b56]">Arrived</dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#161b18]">
                {job.arrivedAt ? formatTime(job.arrivedAt, tz) : "Pending"}
              </dd>
            </div>
            <div>
              <dt className="text-[#525b56]">Completed</dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#161b18]">
                {job.completedAt ? formatTime(job.completedAt, tz) : "Pending"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-[#d4d9d2] bg-[#ffffff] p-5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#525b56]">
            Assigned Technician
          </h3>
          {job.technician ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-base font-bold text-[#161b18]">
                  {job.technician.name}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-[#525b56]">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{job.technician.specialty}</span>
                </p>
              </div>
              {job.technician.vanNumber ? (
                <span className="font-mono-num inline-flex items-center gap-1.5 rounded border border-[#d4d9d2] bg-[#eaede9] px-3 py-1.5 text-xs font-bold text-[#161b18]">
                  <Truck className="h-3.5 w-3.5" />
                  {job.technician.vanNumber}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#525b56]">
              Our dispatcher is assigning the nearest technician for your window.
            </p>
          )}

          {job.company.phone ? (
            <a
              href={`tel:${job.company.phone}`}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#c24914] hover:underline"
            >
              <Phone className="h-3.5 w-3.5" />
              Need to change access info? Call {job.company.phone}
            </a>
          ) : null}
        </section>

        <p className="text-center text-[11px] text-[#525b56]">
          This link only shows your service window, current status, and assigned
          technician.
        </p>
      </div>
    </div>
  );
}
