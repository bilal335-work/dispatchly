export const JOB_STATUSES = [
  "SCHEDULED",
  "EN_ROUTE",
  "ON_SITE",
  "COMPLETED",
  "NEEDS_FOLLOW_UP",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const STATUS_LABELS: Record<JobStatus, string> = {
  SCHEDULED: "Scheduled",
  EN_ROUTE: "En route",
  ON_SITE: "On site",
  COMPLETED: "Completed",
  NEEDS_FOLLOW_UP: "Needs follow-up",
};

const ALLOWED_TRANSITIONS: Record<JobStatus, readonly JobStatus[]> = {
  SCHEDULED: ["EN_ROUTE"],
  EN_ROUTE: ["ON_SITE", "SCHEDULED", "NEEDS_FOLLOW_UP"],
  ON_SITE: ["COMPLETED", "NEEDS_FOLLOW_UP"],
  NEEDS_FOLLOW_UP: ["SCHEDULED", "EN_ROUTE"],
  COMPLETED: [],
};

export function isJobStatus(value: string): value is JobStatus {
  return (JOB_STATUSES as readonly string[]).includes(value);
}

export function getAllowedNextStatuses(current: string): JobStatus[] {
  if (!isJobStatus(current)) return [];
  return [...ALLOWED_TRANSITIONS[current]];
}

export function canTransitionJobStatus(from: string, to: string): boolean {
  if (!isJobStatus(from) || !isJobStatus(to)) return false;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export type TransitionCheckResult =
  | { ok: true; from: JobStatus; to: JobStatus }
  | { ok: false; error: string };

export function validateJobTransition(
  from: string,
  to: string
): TransitionCheckResult {
  if (!isJobStatus(from)) {
    return { ok: false, error: `Unknown current job status: ${from}` };
  }
  if (!isJobStatus(to)) {
    return { ok: false, error: `Unknown target job status: ${to}` };
  }
  if (from === to) {
    return {
      ok: false,
      error: `Job is already in status ${STATUS_LABELS[to]}.`,
    };
  }
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    const allowed = ALLOWED_TRANSITIONS[from];
    const allowedText =
      allowed.length === 0
        ? "none (completed jobs cannot change status)"
        : allowed.map((s) => STATUS_LABELS[s]).join(", ");
    return {
      ok: false,
      error: `Illegal status transition from ${STATUS_LABELS[from]} to ${STATUS_LABELS[to]}. Allowed next statuses: ${allowedText}.`,
    };
  }
  return { ok: true, from, to };
}

export interface TransitionTimestampFields {
  status: JobStatus;
  enRouteAt?: Date | null;
  arrivedAt?: Date | null;
  completedAt?: Date | null;
  etaWindowStart?: Date | null;
  etaWindowEnd?: Date | null;
}

export function buildTransitionUpdates(
  from: JobStatus,
  to: JobStatus,
  now = new Date(),
  existing?: {
    etaWindowStart?: Date | null;
    etaWindowEnd?: Date | null;
  }
): TransitionTimestampFields {
  const updates: TransitionTimestampFields = { status: to };

  if (to === "EN_ROUTE") {
    updates.enRouteAt = now;
    if (!existing?.etaWindowStart || !existing?.etaWindowEnd) {
      updates.etaWindowStart = now;
      updates.etaWindowEnd = new Date(now.getTime() + 30 * 60_000);
    }
  } else if (to === "ON_SITE") {
    updates.arrivedAt = now;
  } else if (to === "COMPLETED") {
    updates.completedAt = now;
  } else if (to === "SCHEDULED" && from === "EN_ROUTE") {
    updates.enRouteAt = null;
  }

  return updates;
}
