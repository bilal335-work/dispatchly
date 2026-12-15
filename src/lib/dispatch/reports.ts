import { JOB_STATUSES, type JobStatus, isJobStatus } from "@/lib/dispatch/state-machine";
import { getDayBoundsUtc, getTodayDateStr } from "@/lib/format";

export interface ReportJobInput {
  id: string;
  jobNumber: string;
  title: string;
  status: string;
  priority: string;
  customerName: string;
  serviceAddress: string;
  technicianId: string | null;
  technicianName: string | null;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  arrivedAt: Date | null;
  completedAt: Date | null;
}

export interface ReportTechnicianInput {
  id: string;
  name: string;
  specialty: string;
  vanNumber: string;
}

export interface OverdueJobItem {
  id: string;
  jobNumber: string;
  title: string;
  customerName: string;
  technicianName: string | null;
  status: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  overdueMinutes: number;
}

export interface TechnicianReportRow {
  technicianId: string;
  name: string;
  specialty: string;
  vanNumber: string;
  assignedToday: number;
  completedToday: number;
  inProgress: number;
  needsFollowUp: number;
  avgOnSiteMinutes: number | null;
}

export interface DispatchReportSummary {
  dateStr: string;
  totalToday: number;
  completedToday: number;
  averageTimeOnSiteMinutes: number | null;
  overdueCount: number;
  overdueJobs: OverdueJobItem[];
  byStatus: Record<JobStatus, number>;
  byTechnician: TechnicianReportRow[];
}

export function isJobOverdue(
  job: Pick<ReportJobInput, "status" | "scheduledStartAt" | "scheduledEndAt">,
  now: Date
): boolean {
  if (job.status === "COMPLETED") return false;
  const nowMs = now.getTime();
  if (job.scheduledEndAt.getTime() < nowMs) return true;
  if (job.status === "SCHEDULED" && job.scheduledStartAt.getTime() < nowMs) {
    return true;
  }
  return false;
}

export function computeDispatchReport(
  jobs: ReportJobInput[],
  technicians: ReportTechnicianInput[],
  timezone: string,
  now = new Date()
): DispatchReportSummary {
  const dateStr = getTodayDateStr(timezone, now);
  const { start: dayStart, end: dayEnd } = getDayBoundsUtc(dateStr, timezone);
  const dayStartMs = dayStart.getTime();
  const dayEndMs = dayEnd.getTime();

  const todaysJobs = jobs.filter((job) => {
    const startMs = job.scheduledStartAt.getTime();
    return startMs >= dayStartMs && startMs < dayEndMs;
  });

  const byStatus: Record<JobStatus, number> = {
    SCHEDULED: 0,
    EN_ROUTE: 0,
    ON_SITE: 0,
    COMPLETED: 0,
    NEEDS_FOLLOW_UP: 0,
  };

  for (const job of todaysJobs) {
    if (isJobStatus(job.status)) {
      byStatus[job.status] += 1;
    }
  }

  const completedToday = jobs.filter((job) => {
    if (job.status !== "COMPLETED") return false;
    if (job.completedAt) {
      const cMs = job.completedAt.getTime();
      return cMs >= dayStartMs && cMs < dayEndMs;
    }
    const sMs = job.scheduledStartAt.getTime();
    return sMs >= dayStartMs && sMs < dayEndMs;
  }).length;

  const onSiteDurations: number[] = [];
  for (const job of jobs) {
    if (job.status === "COMPLETED" && job.arrivedAt && job.completedAt) {
      const diffMin =
        (job.completedAt.getTime() - job.arrivedAt.getTime()) / 60_000;
      if (diffMin >= 0) {
        onSiteDurations.push(diffMin);
      }
    }
  }

  const averageTimeOnSiteMinutes =
    onSiteDurations.length > 0
      ? Math.round(
          onSiteDurations.reduce((sum, v) => sum + v, 0) /
            onSiteDurations.length
        )
      : null;

  const nowMs = now.getTime();
  const overdueJobs: OverdueJobItem[] = [];
  for (const job of jobs) {
    if (!isJobOverdue(job, now)) continue;
    const referenceMs =
      job.scheduledEndAt.getTime() < nowMs
        ? job.scheduledEndAt.getTime()
        : job.scheduledStartAt.getTime();
    overdueJobs.push({
      id: job.id,
      jobNumber: job.jobNumber,
      title: job.title,
      customerName: job.customerName,
      technicianName: job.technicianName,
      status: job.status,
      scheduledStartAt: job.scheduledStartAt.toISOString(),
      scheduledEndAt: job.scheduledEndAt.toISOString(),
      overdueMinutes: Math.max(1, Math.round((nowMs - referenceMs) / 60_000)),
    });
  }
  overdueJobs.sort((a, b) => b.overdueMinutes - a.overdueMinutes);

  const byTechnician: TechnicianReportRow[] = technicians.map((tech) => {
    const techJobs = todaysJobs.filter((j) => j.technicianId === tech.id);
    const techDurations: number[] = [];
    for (const j of techJobs) {
      if (j.status === "COMPLETED" && j.arrivedAt && j.completedAt) {
        const diff = (j.completedAt.getTime() - j.arrivedAt.getTime()) / 60_000;
        if (diff >= 0) techDurations.push(diff);
      }
    }
    return {
      technicianId: tech.id,
      name: tech.name,
      specialty: tech.specialty,
      vanNumber: tech.vanNumber,
      assignedToday: techJobs.length,
      completedToday: techJobs.filter((j) => j.status === "COMPLETED").length,
      inProgress: techJobs.filter(
        (j) => j.status === "EN_ROUTE" || j.status === "ON_SITE"
      ).length,
      needsFollowUp: techJobs.filter((j) => j.status === "NEEDS_FOLLOW_UP")
        .length,
      avgOnSiteMinutes:
        techDurations.length > 0
          ? Math.round(
              techDurations.reduce((sum, v) => sum + v, 0) /
                techDurations.length
            )
          : null,
    };
  });

  // Ensure all statuses are initialized cleanly
  void JOB_STATUSES;

  return {
    dateStr,
    totalToday: todaysJobs.length,
    completedToday,
    averageTimeOnSiteMinutes,
    overdueCount: overdueJobs.length,
    overdueJobs,
    byStatus,
    byTechnician,
  };
}
