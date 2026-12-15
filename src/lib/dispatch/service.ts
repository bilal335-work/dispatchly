import { prisma } from "@/lib/db";
import {
  type ScheduleConflict,
  findTechnicianConflicts,
} from "@/lib/dispatch/conflicts";
import { generateStatusToken } from "@/lib/dispatch/customer-link";
import {
  buildTransitionUpdates,
  validateJobTransition,
} from "@/lib/dispatch/state-machine";
import { getDayBoundsUtc } from "@/lib/format";
import { emitDispatchEvent } from "@/lib/realtime";

export type ServiceError = {
  ok: false;
  status: number;
  code: string;
  error: string;
  conflicts?: ScheduleConflict[];
};

const jobDetailInclude = {
  customer: true,
  technician: true,
  notes: {
    orderBy: { createdAt: "asc" as const },
  },
};

export async function getNextJobNumber(companyId: string): Promise<string> {
  const existing = await prisma.job.findMany({
    where: { companyId },
    select: { jobNumber: true },
  });

  let maxNum = 100;
  for (const row of existing) {
    const match = /^JOB-(\d+)$/i.exec(row.jobNumber);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }

  return `JOB-${maxNum + 1}`;
}

export async function checkConflictsForCompany(
  companyId: string,
  input: {
    technicianId: string | null | undefined;
    scheduledStartAt: Date;
    scheduledEndAt: Date;
    excludeJobId?: string;
  }
): Promise<ScheduleConflict[]> {
  if (!input.technicianId) {
    return [];
  }

  const candidateJobs = await prisma.job.findMany({
    where: {
      companyId,
      technicianId: input.technicianId,
      status: { not: "COMPLETED" },
      ...(input.excludeJobId ? { id: { not: input.excludeJobId } } : {}),
    },
    select: {
      id: true,
      jobNumber: true,
      title: true,
      technicianId: true,
      status: true,
      scheduledStartAt: true,
      scheduledEndAt: true,
      customer: {
        select: { name: true },
      },
    },
  });

  return findTechnicianConflicts(
    input,
    candidateJobs.map((job) => ({
      id: job.id,
      jobNumber: job.jobNumber,
      title: job.title,
      technicianId: job.technicianId,
      status: job.status,
      scheduledStartAt: job.scheduledStartAt,
      scheduledEndAt: job.scheduledEndAt,
      customerName: job.customer.name,
    }))
  );
}

export async function listCompanyJobs(
  companyId: string,
  options: {
    dateStr?: string;
    timezone?: string;
    status?: string;
    technicianId?: string;
    search?: string;
    includeOverdueBeforeDate?: boolean;
  } = {}
) {
  const whereConditions: Record<string, unknown>[] = [{ companyId }];

  if (options.dateStr && options.timezone) {
    const { start, end } = getDayBoundsUtc(options.dateStr, options.timezone);
    if (options.includeOverdueBeforeDate) {
      whereConditions.push({
        OR: [
          { scheduledStartAt: { gte: start, lt: end } },
          {
            scheduledStartAt: { lt: start },
            status: { not: "COMPLETED" },
          },
        ],
      });
    } else {
      whereConditions.push({
        scheduledStartAt: { gte: start, lt: end },
      });
    }
  }

  if (options.status && options.status !== "ALL") {
    whereConditions.push({ status: options.status });
  }

  if (options.technicianId === "UNASSIGNED") {
    whereConditions.push({ technicianId: null });
  } else if (options.technicianId && options.technicianId !== "ALL") {
    whereConditions.push({ technicianId: options.technicianId });
  }

  if (options.search && options.search.trim()) {
    const q = options.search.trim();
    whereConditions.push({
      OR: [
        { jobNumber: { contains: q } },
        { title: { contains: q } },
        { serviceAddress: { contains: q } },
        { customer: { name: { contains: q } } },
      ],
    });
  }

  return prisma.job.findMany({
    where: { AND: whereConditions },
    include: jobDetailInclude,
    orderBy: [{ scheduledStartAt: "asc" }, { jobNumber: "asc" }],
  });
}

export interface CreateJobInput {
  customerId: string;
  technicianId?: string | null;
  title: string;
  tradeType: string;
  priority: "NORMAL" | "URGENT";
  serviceAddress?: string;
  summary?: string;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  etaWindowStart?: Date | null;
  etaWindowEnd?: Date | null;
  initialNote?: string;
  authorName?: string;
  acknowledgeConflicts?: boolean;
}

export async function createDispatchJob(
  companyId: string,
  input: CreateJobInput
): Promise<
  | { ok: true; job: Awaited<ReturnType<typeof prisma.job.findFirstOrThrow>>; conflicts: ScheduleConflict[] }
  | ServiceError
> {
  if (input.scheduledEndAt <= input.scheduledStartAt) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_WINDOW",
      error: "Scheduled end time must be after start time.",
    };
  }

  const customer = await prisma.customer.findFirst({
    where: { id: input.customerId, companyId },
  });
  if (!customer) {
    return {
      ok: false,
      status: 404,
      code: "CUSTOMER_NOT_FOUND",
      error: "Selected customer does not belong to this company.",
    };
  }

  const technicianId = input.technicianId || null;
  if (technicianId) {
    const tech = await prisma.technician.findFirst({
      where: { id: technicianId, companyId },
    });
    if (!tech) {
      return {
        ok: false,
        status: 404,
        code: "TECHNICIAN_NOT_FOUND",
        error: "Selected technician does not belong to this company.",
      };
    }
  }

  const conflicts = await checkConflictsForCompany(companyId, {
    technicianId,
    scheduledStartAt: input.scheduledStartAt,
    scheduledEndAt: input.scheduledEndAt,
  });

  if (conflicts.length > 0 && !input.acknowledgeConflicts) {
    return {
      ok: false,
      status: 409,
      code: "SCHEDULE_CONFLICT",
      error: `Technician already has ${conflicts.length} overlapping job${conflicts.length === 1 ? "" : "s"} in that time window.`,
      conflicts,
    };
  }

  const jobNumber = await getNextJobNumber(companyId);
  const serviceAddress =
    input.serviceAddress?.trim() || customer.serviceAddress;

  const job = await prisma.job.create({
    data: {
      jobNumber,
      companyId,
      customerId: customer.id,
      technicianId,
      title: input.title.trim(),
      tradeType: input.tradeType.trim() || "Plumbing",
      priority: input.priority,
      status: "SCHEDULED",
      serviceAddress,
      summary: input.summary?.trim() ?? "",
      scheduledStartAt: input.scheduledStartAt,
      scheduledEndAt: input.scheduledEndAt,
      etaWindowStart: input.etaWindowStart ?? input.scheduledStartAt,
      etaWindowEnd: input.etaWindowEnd ?? input.scheduledEndAt,
      statusToken: generateStatusToken(),
      ...(input.initialNote?.trim()
        ? {
            notes: {
              create: {
                authorName: input.authorName || "Dispatcher",
                authorRole: "DISPATCHER",
                body: input.initialNote.trim(),
              },
            },
          }
        : {}),
    },
    include: jobDetailInclude,
  });

  emitDispatchEvent({
    type: "job.created",
    companyId,
    jobId: job.id,
    statusToken: job.statusToken,
    timestamp: new Date().toISOString(),
  });

  return { ok: true, job, conflicts };
}

export interface UpdateJobInput {
  technicianId?: string | null;
  title?: string;
  tradeType?: string;
  priority?: "NORMAL" | "URGENT";
  serviceAddress?: string;
  summary?: string;
  scheduledStartAt?: Date;
  scheduledEndAt?: Date;
  etaWindowStart?: Date | null;
  etaWindowEnd?: Date | null;
  acknowledgeConflicts?: boolean;
}

export async function updateDispatchJob(
  companyId: string,
  jobId: string,
  input: UpdateJobInput
): Promise<
  | { ok: true; job: Awaited<ReturnType<typeof prisma.job.findFirstOrThrow>>; conflicts: ScheduleConflict[] }
  | ServiceError
> {
  const existing = await prisma.job.findFirst({
    where: { id: jobId, companyId },
  });
  if (!existing) {
    return {
      ok: false,
      status: 404,
      code: "JOB_NOT_FOUND",
      error: "Job not found.",
    };
  }

  const nextTechId =
    input.technicianId !== undefined ? input.technicianId : existing.technicianId;
  const nextStart = input.scheduledStartAt ?? existing.scheduledStartAt;
  const nextEnd = input.scheduledEndAt ?? existing.scheduledEndAt;

  if (nextEnd <= nextStart) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_WINDOW",
      error: "Scheduled end time must be after start time.",
    };
  }

  if (nextTechId) {
    const tech = await prisma.technician.findFirst({
      where: { id: nextTechId, companyId },
    });
    if (!tech) {
      return {
        ok: false,
        status: 404,
        code: "TECHNICIAN_NOT_FOUND",
        error: "Selected technician does not belong to this company.",
      };
    }
  }

  const schedulingChanged =
    nextTechId !== existing.technicianId ||
    nextStart.getTime() !== existing.scheduledStartAt.getTime() ||
    nextEnd.getTime() !== existing.scheduledEndAt.getTime();

  const conflicts =
    schedulingChanged && existing.status !== "COMPLETED"
      ? await checkConflictsForCompany(companyId, {
          technicianId: nextTechId,
          scheduledStartAt: nextStart,
          scheduledEndAt: nextEnd,
          excludeJobId: existing.id,
        })
      : [];

  if (conflicts.length > 0 && !input.acknowledgeConflicts) {
    return {
      ok: false,
      status: 409,
      code: "SCHEDULE_CONFLICT",
      error: `Technician already has ${conflicts.length} overlapping job${conflicts.length === 1 ? "" : "s"} in that time window.`,
      conflicts,
    };
  }

  const updated = await prisma.job.update({
    where: { id: existing.id },
    data: {
      ...(input.technicianId !== undefined ? { technicianId: input.technicianId } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.tradeType !== undefined ? { tradeType: input.tradeType.trim() } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.serviceAddress !== undefined
        ? { serviceAddress: input.serviceAddress.trim() }
        : {}),
      ...(input.summary !== undefined ? { summary: input.summary.trim() } : {}),
      ...(input.scheduledStartAt !== undefined
        ? { scheduledStartAt: input.scheduledStartAt }
        : {}),
      ...(input.scheduledEndAt !== undefined
        ? { scheduledEndAt: input.scheduledEndAt }
        : {}),
      ...(input.etaWindowStart !== undefined
        ? { etaWindowStart: input.etaWindowStart }
        : {}),
      ...(input.etaWindowEnd !== undefined
        ? { etaWindowEnd: input.etaWindowEnd }
        : {}),
    },
    include: jobDetailInclude,
  });

  emitDispatchEvent({
    type: "job.updated",
    companyId,
    jobId: updated.id,
    statusToken: updated.statusToken,
    timestamp: new Date().toISOString(),
  });

  return { ok: true, job: updated, conflicts };
}

export async function transitionDispatchJob(
  companyId: string,
  jobId: string,
  input: {
    toStatus: string;
    note?: string;
    authorName: string;
    authorRole?: "DISPATCHER" | "TECHNICIAN";
  }
): Promise<
  | { ok: true; job: Awaited<ReturnType<typeof prisma.job.findFirstOrThrow>> }
  | ServiceError
> {
  const existing = await prisma.job.findFirst({
    where: { id: jobId, companyId },
  });
  if (!existing) {
    return {
      ok: false,
      status: 404,
      code: "JOB_NOT_FOUND",
      error: "Job not found.",
    };
  }

  const check = validateJobTransition(existing.status, input.toStatus);
  if (!check.ok) {
    return {
      ok: false,
      status: 422,
      code: "ILLEGAL_TRANSITION",
      error: check.error,
    };
  }

  const updates = buildTransitionUpdates(check.from, check.to, new Date(), {
    etaWindowStart: existing.etaWindowStart,
    etaWindowEnd: existing.etaWindowEnd,
  });

  const noteBody = input.note?.trim();

  const updated = await prisma.$transaction(async (tx) => {
    const job = await tx.job.update({
      where: { id: existing.id },
      data: updates,
      include: jobDetailInclude,
    });

    if (noteBody) {
      await tx.jobNote.create({
        data: {
          jobId: existing.id,
          authorName: input.authorName,
          authorRole: input.authorRole ?? "DISPATCHER",
          body: noteBody,
        },
      });
      return tx.job.findUniqueOrThrow({
        where: { id: existing.id },
        include: jobDetailInclude,
      });
    }

    return job;
  });

  emitDispatchEvent({
    type: "job.transitioned",
    companyId,
    jobId: updated.id,
    statusToken: updated.statusToken,
    timestamp: new Date().toISOString(),
  });

  return { ok: true, job: updated };
}

export async function addDispatchJobNote(
  companyId: string,
  jobId: string,
  input: {
    body: string;
    authorName: string;
    authorRole: "DISPATCHER" | "TECHNICIAN";
  }
) {
  const existing = await prisma.job.findFirst({
    where: { id: jobId, companyId },
    select: { id: true, statusToken: true },
  });
  if (!existing) {
    return {
      ok: false as const,
      status: 404,
      code: "JOB_NOT_FOUND",
      error: "Job not found.",
    };
  }

  const trimmed = input.body.trim();
  if (!trimmed) {
    return {
      ok: false as const,
      status: 400,
      code: "EMPTY_NOTE",
      error: "Note body cannot be empty.",
    };
  }

  const note = await prisma.jobNote.create({
    data: {
      jobId: existing.id,
      authorName: input.authorName.trim() || "Dispatcher",
      authorRole: input.authorRole,
      body: trimmed,
    },
  });

  emitDispatchEvent({
    type: "note.added",
    companyId,
    jobId: existing.id,
    statusToken: existing.statusToken,
    timestamp: new Date().toISOString(),
  });

  return { ok: true as const, note };
}
