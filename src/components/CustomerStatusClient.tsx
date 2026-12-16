"use client";

import { useCallback, useState } from "react";
import { CheckCircle2, Clock, MapPin, Phone, Truck, Wrench } from "lucide-react";
import type { PublicCustomerJobView } from "@/lib/dispatch/customer-link";
import { formatTime, formatTimeRange } from "@/lib/format";
import { JobStatusBadge, LiveIndicator } from "@/components/StatusBadge";
import { useDispatchRealtime } from "@/components/useDispatchRealtime";
import { Logo } from "@/components/Logo";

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
    <div className="min-h-screen bg-[#e9ebee] px-4 py-8 text-[#1a222c]">
      <div className="mx-auto max-w-lg space-y-3">
        <header className="border border-[#aeb6c0] bg-[#161d25] p-4 text-[#eef1f4]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Logo size={24} variant="dark" />
              <div>
                <p className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#93a1af]">
                  Service Status Link
                </p>
                <h1 className="text-[16px] font-bold text-[#eef1f4]">
                  {job.company.name}
                </h1>
              </div>
            </div>
            <LiveIndicator
              dark
              state={connectionState}
              lastUpdatedLabel={formatTime(lastUpdatedAt, tz)}
            />
          </div>
          {job.company.phone ? (
            <p className="mt-2.5 border-t border-[#2a3441] pt-2 text-[12px] text-[#93a1af]">
              Dispatch desk:{" "}
              <a
                href={`tel:${job.company.phone}`}
                className="font-mono-num font-semibold text-[#eef1f4] hover:underline"
              >
                {job.company.phone}
              </a>
            </p>
          ) : null}
        </header>

        <section className="border border-[#c6ccd3] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-[12px] font-bold text-[#5a6572]">
              {job.jobNumber} · {job.tradeType}
            </span>
            <JobStatusBadge status={job.status} />
          </div>

          <h2 className="mt-2 text-xl font-bold text-[#1a222c]">{job.title}</h2>

          <p className="mt-2 flex items-start gap-2 text-[13px] text-[#5a6572]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{job.serviceAddress}</span>
          </p>

          <div className="mt-4 border border-[#c6ccd3] border-l-4 border-l-[#161d25] bg-[#eef0f3] p-4">
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Arrival ETA Window
            </p>
            <p className="font-mono-num mt-1 flex items-center gap-2 text-lg font-bold text-[#1a222c]">
              <Clock className="h-4 w-4 text-[#2563a8]" />
              {job.etaWindowStart && job.etaWindowEnd
                ? formatTimeRange(job.etaWindowStart, job.etaWindowEnd, tz)
                : formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)}
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-[#5a6572]">
              Scheduled window:{" "}
              {formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)} (
              {tz})
            </p>
          </div>

          {job.status === "NEEDS_FOLLOW_UP" ? (
            <div className="mt-4 border border-[#d94f16] border-l-4 bg-[#eef0f3] p-3.5 text-[13px] text-[#1a222c]">
              <p className="font-semibold text-[#b53f0f]">
                Follow-up visit required
              </p>
              <p className="mt-1 text-[12px] text-[#5a6572]">
                Our technician noted that a follow-up visit or part order is needed.
                Call {job.company.phone || "the dispatch desk"} if you need to
                reschedule immediately.
              </p>
            </div>
          ) : (
            <ol
              className="mt-5 grid grid-cols-4 divide-x divide-[#c6ccd3] border border-[#c6ccd3]"
              aria-label="Job progress"
            >
              {PROGRESS_STEPS.map((step, idx) => {
                const done = stepIndex > idx;
                const current = stepIndex === idx;
                const cellCls = current
                  ? "bg-[#161d25] text-[#eef1f4]"
                  : done
                    ? "bg-[#ffffff] text-[#1e7a4f]"
                    : "bg-[#eef0f3] text-[#5a6572]";
                return (
                  <li
                    key={step.key}
                    aria-current={current ? "step" : undefined}
                    className={`px-2 py-2.5 text-center ${cellCls}`}
                  >
                    {current ? (
                      <span className="font-mono-num mx-auto inline-flex h-4 w-4 items-center justify-center text-[11px] font-bold leading-none">
                        {idx + 1}
                      </span>
                    ) : done ? (
                      <CheckCircle2 className="mx-auto h-4 w-4" aria-hidden="true" />
                    ) : (
                      <span className="font-mono-num mx-auto inline-flex h-4 w-4 items-center justify-center text-[11px] font-semibold leading-none text-[#5a6572]/75">
                        {idx + 1}
                      </span>
                    )}
                    <p className="font-mono-num mt-1 text-[10px] font-semibold uppercase tracking-wider">
                      {step.label}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="mt-5 grid grid-cols-3 divide-x divide-[#c6ccd3] border border-[#c6ccd3] text-[12px]">
            <div className="px-3 py-2">
              <dt className="font-mono-num text-[10px] uppercase tracking-wider text-[#5a6572]">
                En route
              </dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#1a222c]">
                {job.enRouteAt ? formatTime(job.enRouteAt, tz) : "Pending"}
              </dd>
            </div>
            <div className="px-3 py-2">
              <dt className="font-mono-num text-[10px] uppercase tracking-wider text-[#5a6572]">
                Arrived
              </dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#1a222c]">
                {job.arrivedAt ? formatTime(job.arrivedAt, tz) : "Pending"}
              </dd>
            </div>
            <div className="px-3 py-2">
              <dt className="font-mono-num text-[10px] uppercase tracking-wider text-[#5a6572]">
                Completed
              </dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#1a222c]">
                {job.completedAt ? formatTime(job.completedAt, tz) : "Pending"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="border border-[#c6ccd3] bg-[#ffffff] p-5">
          <h3 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
            Assigned Technician
          </h3>
          {job.technician ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-bold text-[#1a222c]">
                  {job.technician.name}
                </p>
                <p className="flex items-center gap-1.5 text-[12px] text-[#5a6572]">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{job.technician.specialty}</span>
                </p>
              </div>
              {job.technician.vanNumber ? (
                <span className="font-mono-num inline-flex items-center gap-1.5 border border-[#c6ccd3] bg-[#eef0f3] px-3 py-1.5 text-[12px] font-bold text-[#1a222c]">
                  <Truck className="h-3.5 w-3.5" />
                  {job.technician.vanNumber}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-[13px] text-[#5a6572]">
              Our dispatcher is assigning the nearest technician for your window.
            </p>
          )}

          {job.company.phone ? (
            <a
              href={`tel:${job.company.phone}`}
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#d94f16] hover:underline"
            >
              <Phone className="h-3.5 w-3.5" />
              Need to change access info? Call {job.company.phone}
            </a>
          ) : null}
        </section>

        <p className="font-mono-num text-center text-[11px] text-[#5a6572]">
          Scoped status link. Only shows service window, live progress, and
          assigned van.
        </p>
      </div>
    </div>
  );
}
