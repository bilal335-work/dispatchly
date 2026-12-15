import crypto from "node:crypto";
import { STATUS_LABELS, isJobStatus } from "@/lib/dispatch/state-machine";

export function generateStatusToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export interface ScopedJobInput {
  jobNumber: string;
  title: string;
  tradeType: string;
  status: string;
  serviceAddress: string;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  etaWindowStart: Date | null;
  etaWindowEnd: Date | null;
  enRouteAt: Date | null;
  arrivedAt: Date | null;
  completedAt: Date | null;
  updatedAt: Date;
  company: {
    name: string;
    phone: string;
    timezone: string;
  };
  technician: {
    name: string;
    specialty: string;
    vanNumber: string;
  } | null;
}

export interface PublicCustomerJobView {
  jobNumber: string;
  title: string;
  tradeType: string;
  status: string;
  statusLabel: string;
  serviceAddress: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  etaWindowStart: string | null;
  etaWindowEnd: string | null;
  enRouteAt: string | null;
  arrivedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
  company: {
    name: string;
    phone: string;
    timezone: string;
  };
  technician: {
    name: string;
    specialty: string;
    vanNumber: string;
  } | null;
}

// Explicit whitelist so internal dispatch notes, customer emails/phones, and company IDs never leak.
export function toPublicCustomerJobView(
  job: ScopedJobInput
): PublicCustomerJobView {
  const statusLabel = isJobStatus(job.status)
    ? STATUS_LABELS[job.status]
    : job.status;

  const etaStart = job.etaWindowStart ?? job.scheduledStartAt;
  const etaEnd = job.etaWindowEnd ?? job.scheduledEndAt;

  return {
    jobNumber: job.jobNumber,
    title: job.title,
    tradeType: job.tradeType,
    status: job.status,
    statusLabel,
    serviceAddress: job.serviceAddress,
    scheduledStartAt: job.scheduledStartAt.toISOString(),
    scheduledEndAt: job.scheduledEndAt.toISOString(),
    etaWindowStart: etaStart ? etaStart.toISOString() : null,
    etaWindowEnd: etaEnd ? etaEnd.toISOString() : null,
    enRouteAt: job.enRouteAt ? job.enRouteAt.toISOString() : null,
    arrivedAt: job.arrivedAt ? job.arrivedAt.toISOString() : null,
    completedAt: job.completedAt ? job.completedAt.toISOString() : null,
    updatedAt: job.updatedAt.toISOString(),
    company: {
      name: job.company.name,
      phone: job.company.phone,
      timezone: job.company.timezone,
    },
    technician: job.technician
      ? {
          name: job.technician.name,
          specialty: job.technician.specialty,
          vanNumber: job.technician.vanNumber,
        }
      : null,
  };
}
