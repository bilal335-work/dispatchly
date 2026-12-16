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
    <div className="min-h-screen bg-[#dde5ec] px-4 py-8 text-[#0d2138]">
      <div className="mx-auto max-w-lg space-y-3">
        <header className="border border-[#7f9ab0] bg-[#081a30] p-4 text-[#edf3f8]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Logo size={24} variant="dark" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9db4ca]">
                  Service status link
                </p>
                <h1 className="font-cond text-[28px] font-bold uppercase leading-none tracking-wide text-[#edf3f8]">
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
            <p className="mt-2.5 border-t border-[#1c3858] pt-2 text-[12px] text-[#9db4ca]">
              Dispatch desk:{" "}
              <a
                href={`tel:${job.company.phone}`}
                className="font-mono-num font-semibold text-[#edf3f8] hover:underline"
              >
                {job.company.phone}
              </a>
            </p>
          ) : null}
        </header>

        <section className="border border-[#b4c5d4] bg-[#f7fafc] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-[12px] font-bold text-[#4d6379]">
              {job.jobNumber} · {job.tradeType}
            </span>
            <JobStatusBadge status={job.status} />
          </div>

          <h2 className="mt-2 text-[24px] font-bold leading-snug text-[#0d2138]">{job.title}</h2>

          <p className="mt-2 flex items-start gap-2 text-[13px] text-[#4d6379]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{job.serviceAddress}</span>
          </p>

          <div className="mt-4 border border-[#b4c5d4] bg-[#e2eaf1] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4d6379]">
              Arrival window
            </p>
            <p className="font-mono-num mt-1 flex items-center gap-2 text-[28px] font-semibold leading-none text-[#0d2138]">
              <Clock className="h-5 w-5 shrink-0 text-[#175f9e]" aria-hidden="true" />
              {job.etaWindowStart && job.etaWindowEnd
                ? formatTimeRange(job.etaWindowStart, job.etaWindowEnd, tz)
                : formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)}
            </p>
            <p className="font-mono-num mt-1 text-[11px] text-[#4d6379]">
              Scheduled window:{" "}
              {formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)} (
              {tz})
            </p>
          </div>

          {job.status === "NEEDS_FOLLOW_UP" ? (
            <div className="mt-4 border border-[#d9480f] bg-[#e2eaf1] p-3.5 text-[13px] text-[#0d2138]">
              <p className="font-semibold text-[#b93c0b]">
                Follow-up visit required
              </p>
              <p className="mt-1 text-[12px] text-[#4d6379]">
                Our technician noted that a follow-up visit or part order is needed.
                Call {job.company.phone || "the dispatch desk"} if you need to
                reschedule immediately.
              </p>
            </div>
          ) : (
            <ol
              className="mt-5 grid grid-cols-4 divide-x divide-[#b4c5d4] border border-[#b4c5d4]"
              aria-label="Job progress"
            >
              {PROGRESS_STEPS.map((step, idx) => {
                const done = stepIndex > idx;
                const current = stepIndex === idx;
                const cellCls = current
                  ? "bg-[#081a30] text-[#edf3f8]"
                  : done
                    ? "bg-[#f7fafc] text-[#14704a]"
                    : "bg-[#e2eaf1] text-[#4d6379]";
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
                      <span className="font-mono-num mx-auto inline-flex h-4 w-4 items-center justify-center text-[11px] font-semibold leading-none text-[#4d6379]/75">
                        {idx + 1}
                      </span>
                    )}
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider">
                      {step.label}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="mt-5 grid grid-cols-3 divide-x divide-[#b4c5d4] border border-[#b4c5d4] text-[12px]">
            <div className="px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wider text-[#4d6379]">
                En route
              </dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#0d2138]">
                {job.enRouteAt ? formatTime(job.enRouteAt, tz) : "Pending"}
              </dd>
            </div>
            <div className="px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wider text-[#4d6379]">
                Arrived
              </dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#0d2138]">
                {job.arrivedAt ? formatTime(job.arrivedAt, tz) : "Pending"}
              </dd>
            </div>
            <div className="px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wider text-[#4d6379]">
                Completed
              </dt>
              <dd className="font-mono-num mt-0.5 font-semibold text-[#0d2138]">
                {job.completedAt ? formatTime(job.completedAt, tz) : "Pending"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="border border-[#b4c5d4] bg-[#f7fafc] p-5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#4d6379]">
            Assigned technician
          </h3>
          {job.technician ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-bold text-[#0d2138]">
                  {job.technician.name}
                </p>
                <p className="flex items-center gap-1.5 text-[12px] text-[#4d6379]">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{job.technician.specialty}</span>
                </p>
              </div>
              {job.technician.vanNumber ? (
                <span className="font-mono-num inline-flex items-center gap-1.5 border border-[#081a30] bg-[#081a30] px-3 py-2 text-[13px] font-bold text-[#edf3f8]">
                  <Truck className="h-3.5 w-3.5" />
                  {job.technician.vanNumber}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-[13px] text-[#4d6379]">
              Our dispatcher is assigning the nearest technician for your window.
            </p>
          )}

          {job.company.phone ? (
            <a
              href={`tel:${job.company.phone}`}
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#d9480f] hover:underline"
            >
              <Phone className="h-3.5 w-3.5" />
              Need to change access info? Call {job.company.phone}
            </a>
          ) : null}
        </section>

        <p className="text-center text-[11px] font-medium text-[#4d6379]">
          Scoped status link. Only shows service window, live progress, and
          assigned van.
        </p>
      </div>
    </div>
  );
}
