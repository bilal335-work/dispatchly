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
    <div className="min-h-screen bg-[#eef1f4] px-4 py-8 text-[#182a3d]">
      <div className="mx-auto max-w-lg space-y-3">
        <header className="px-1 py-2 text-[#182a3d]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Logo size={24} variant="dark" />
              <div>
                <p className="text-[12px] font-semibold text-[#55687a]">
                  Your service visit
                </p>
                <h1 className="text-[22px] font-semibold leading-tight text-[#182a3d]">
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
            <p className="mt-2.5 border-t border-[#d7dfe6] pt-2 text-[12px] text-[#55687a]">
              Call us:{" "}
              <a
                href={`tel:${job.company.phone}`}
                className="tabular-nums font-semibold text-[#182a3d] hover:underline"
              >
                {job.company.phone}
              </a>
            </p>
          ) : null}
        </header>

        <section className="bg-[#fbfcfd] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="tabular-nums text-[12px] font-semibold text-[#55687a]">
              {job.jobNumber} · {job.tradeType}
            </span>
            <JobStatusBadge status={job.status} />
          </div>

          <h2 className="mt-2 text-[24px] font-semibold leading-snug text-[#182a3d]">{job.title}</h2>

          <p className="mt-2 flex items-start gap-2 text-[13px] text-[#55687a]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{job.serviceAddress}</span>
          </p>

          <div className="mt-5 border-t border-[#d7dfe6] pt-4">
            <p className="text-[12px] font-medium text-[#55687a]">
              Arrival window
            </p>
            <p className="tabular-nums mt-1 flex items-center gap-2 text-[22px] font-semibold leading-tight text-[#182a3d]">
              <Clock className="h-5 w-5 shrink-0 text-[#55687a]" aria-hidden="true" />
              {job.etaWindowStart && job.etaWindowEnd
                ? formatTimeRange(job.etaWindowStart, job.etaWindowEnd, tz)
                : formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)}
            </p>
            <p className="tabular-nums mt-1 text-[11px] text-[#55687a]">
              Scheduled window:{" "}
              {formatTimeRange(job.scheduledStartAt, job.scheduledEndAt, tz)} (
              {tz})
            </p>
          </div>

          {job.status === "NEEDS_FOLLOW_UP" ? (
            <div className="mt-5 border-t border-[#d7dfe6] pt-4 text-[13px] text-[#182a3d]">
              <p className="font-semibold text-[#9a3412]">
                Follow-up visit required
              </p>
              <p className="mt-1 text-[12px] text-[#55687a]">
                Our technician noted that a follow-up visit or part order is needed.
                Call {job.company.phone || "the dispatch desk"} if you need to
                reschedule immediately.
              </p>
            </div>
          ) : (
            <ol
              className="mt-6 grid grid-cols-4 border-t border-[#d7dfe6] pt-3"
              aria-label="Job progress"
            >
              {PROGRESS_STEPS.map((step, idx) => {
                const done = stepIndex > idx;
                const current = stepIndex === idx;
                const cellCls = current
                  ? "font-semibold text-[#182a3d]"
                  : done
                    ? "text-[#2f7a52]"
                    : "text-[#71859a]";
                return (
                  <li
                    key={step.key}
                    aria-current={current ? "step" : undefined}
                    className={`px-1 py-1 text-center ${cellCls}`}
                  >
                    {current ? (
                      <span className="tabular-nums mx-auto inline-flex h-4 w-4 items-center justify-center text-[11px] font-semibold leading-none">
                        {idx + 1}
                      </span>
                    ) : done ? (
                      <CheckCircle2 className="mx-auto h-4 w-4" aria-hidden="true" />
                    ) : (
                      <span className="tabular-nums mx-auto inline-flex h-4 w-4 items-center justify-center text-[11px] font-semibold leading-none text-[#55687a]/75">
                        {idx + 1}
                      </span>
                    )}
                    <p className="mt-1 text-[12px] font-semibold ">
                      {step.label}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="mt-6 grid grid-cols-3 border-t border-[#d7dfe6] pt-3 text-[12px]">
            <div className="px-1 py-1">
              <dt className="text-[12px] text-[#55687a]">
                En route
              </dt>
              <dd className="tabular-nums mt-0.5 font-semibold text-[#182a3d]">
                {job.enRouteAt ? formatTime(job.enRouteAt, tz) : "Pending"}
              </dd>
            </div>
            <div className="px-1 py-1">
              <dt className="text-[12px] text-[#55687a]">
                Arrived
              </dt>
              <dd className="tabular-nums mt-0.5 font-semibold text-[#182a3d]">
                {job.arrivedAt ? formatTime(job.arrivedAt, tz) : "Pending"}
              </dd>
            </div>
            <div className="px-1 py-1">
              <dt className="text-[12px] text-[#55687a]">
                Completed
              </dt>
              <dd className="tabular-nums mt-0.5 font-semibold text-[#182a3d]">
                {job.completedAt ? formatTime(job.completedAt, tz) : "Pending"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-[#fbfcfd] p-5">
          <h3 className="text-[12px] font-medium text-[#55687a]">
            Assigned technician
          </h3>
          {job.technician ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-semibold text-[#182a3d]">
                  {job.technician.name}
                </p>
                <p className="flex items-center gap-1.5 text-[12px] text-[#55687a]">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{job.technician.specialty}</span>
                </p>
              </div>
              {job.technician.vanNumber ? (
                <span className="tabular-nums inline-flex items-center gap-1.5 text-[13px] font-medium text-[#55687a]">
                  <Truck className="h-3.5 w-3.5" />
                  {job.technician.vanNumber}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-[13px] text-[#55687a]">
              A technician has not been assigned yet. We will update this page when one is.
            </p>
          )}

          {job.company.phone ? (
            <a
              href={`tel:${job.company.phone}`}
              className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#182a3d] underline-offset-2 hover:underline"
            >
              <Phone className="h-3.5 w-3.5" />
              Need to change access info? Call {job.company.phone}
            </a>
          ) : null}
        </section>

        <p className="text-center text-[11px] font-medium text-[#55687a]">
          This link only shows your service window, progress and assigned van.
        </p>
      </div>
    </div>
  );
}
