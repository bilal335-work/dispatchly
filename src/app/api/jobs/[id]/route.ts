import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import {
  checkConflictsForCompany,
  updateDispatchJob,
} from "@/lib/dispatch/service";
import { getAllowedNextStatuses } from "@/lib/dispatch/state-machine";

const patchJobSchema = z.object({
  technicianId: z.string().nullable().optional(),
  title: z.string().trim().min(2).max(160).optional(),
  tradeType: z.string().trim().min(2).max(60).optional(),
  priority: z.enum(["NORMAL", "URGENT"]).optional(),
  serviceAddress: z.string().trim().min(3).max(220).optional(),
  summary: z.string().trim().max(1000).optional(),
  scheduledStartAt: z.string().datetime().optional(),
  scheduledEndAt: z.string().datetime().optional(),
  etaWindowStart: z.string().datetime().nullable().optional(),
  etaWindowEnd: z.string().datetime().nullable().optional(),
  acknowledgeConflicts: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const { id } = await context.params;
  const job = await prisma.job.findFirst({
    where: { id, companyId: session.company.id },
    include: {
      customer: true,
      technician: true,
      notes: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!job) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  const conflicts =
    job.technicianId && job.status !== "COMPLETED"
      ? await checkConflictsForCompany(session.company.id, {
          technicianId: job.technicianId,
          scheduledStartAt: job.scheduledStartAt,
          scheduledEndAt: job.scheduledEndAt,
          excludeJobId: job.id,
        })
      : [];

  return NextResponse.json({
    job,
    allowedNextStatuses: getAllowedNextStatuses(job.status),
    conflicts,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const { id } = await context.params;
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = patchJobSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid job update payload." },
      { status: 400 }
    );
  }

  const result = await updateDispatchJob(session.company.id, id, {
    technicianId: parsed.data.technicianId,
    title: parsed.data.title,
    tradeType: parsed.data.tradeType,
    priority: parsed.data.priority,
    serviceAddress: parsed.data.serviceAddress,
    summary: parsed.data.summary,
    scheduledStartAt: parsed.data.scheduledStartAt
      ? new Date(parsed.data.scheduledStartAt)
      : undefined,
    scheduledEndAt: parsed.data.scheduledEndAt
      ? new Date(parsed.data.scheduledEndAt)
      : undefined,
    etaWindowStart:
      parsed.data.etaWindowStart === null
        ? null
        : parsed.data.etaWindowStart
          ? new Date(parsed.data.etaWindowStart)
          : undefined,
    etaWindowEnd:
      parsed.data.etaWindowEnd === null
        ? null
        : parsed.data.etaWindowEnd
          ? new Date(parsed.data.etaWindowEnd)
          : undefined,
    acknowledgeConflicts: parsed.data.acknowledgeConflicts,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code, conflicts: result.conflicts },
      { status: result.status }
    );
  }

  return NextResponse.json({
    job: result.job,
    conflicts: result.conflicts,
  });
}
