export interface ConflictCandidate {
  technicianId: string | null | undefined;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  excludeJobId?: string;
}

export interface ExistingJobForConflict {
  id: string;
  jobNumber: string;
  title: string;
  technicianId: string | null;
  status: string;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  customerName: string;
}

export interface ScheduleConflict {
  jobId: string;
  jobNumber: string;
  title: string;
  customerName: string;
  status: string;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  overlapMinutes: number;
}

export interface ConflictOptions {
  includeCompleted?: boolean;
}

export function findTechnicianConflicts(
  candidate: ConflictCandidate,
  existingJobs: ExistingJobForConflict[],
  options: ConflictOptions = {}
): ScheduleConflict[] {
  if (!candidate.technicianId) {
    return [];
  }

  const candStart = candidate.scheduledStartAt.getTime();
  const candEnd = candidate.scheduledEndAt.getTime();
  if (!Number.isFinite(candStart) || !Number.isFinite(candEnd) || candEnd <= candStart) {
    return [];
  }

  const includeCompleted = options.includeCompleted ?? false;
  const conflicts: ScheduleConflict[] = [];

  for (const job of existingJobs) {
    if (candidate.excludeJobId && job.id === candidate.excludeJobId) {
      continue;
    }
    if (job.technicianId !== candidate.technicianId) {
      continue;
    }
    if (!includeCompleted && job.status === "COMPLETED") {
      continue;
    }

    const existStart = job.scheduledStartAt.getTime();
    const existEnd = job.scheduledEndAt.getTime();

    // Touching endpoints (e.g. 10:00-11:00 and 11:00-12:00) do not conflict.
    if (candStart < existEnd && candEnd > existStart) {
      const overlapStart = Math.max(candStart, existStart);
      const overlapEnd = Math.min(candEnd, existEnd);
      const overlapMinutes = Math.max(
        1,
        Math.round((overlapStart < overlapEnd ? overlapEnd - overlapStart : 0) / 60_000)
      );

      conflicts.push({
        jobId: job.id,
        jobNumber: job.jobNumber,
        title: job.title,
        customerName: job.customerName,
        status: job.status,
        scheduledStartAt: job.scheduledStartAt,
        scheduledEndAt: job.scheduledEndAt,
        overlapMinutes,
      });
    }
  }

  conflicts.sort(
    (a, b) => a.scheduledStartAt.getTime() - b.scheduledStartAt.getTime()
  );

  return conflicts;
}
