import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { createDispatchJob, listCompanyJobs } from "@/lib/dispatch/service";
import { getTodayDateStr } from "@/lib/format";

const createJobSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  technicianId: z.string().nullable().optional(),
  title: z.string().trim().min(2, "Job title is required").max(160),
  tradeType: z.string().trim().min(2).max(60).default("Plumbing"),
  priority: z.enum(["NORMAL", "URGENT"]).default("NORMAL"),
  serviceAddress: z.string().trim().max(220).optional(),
  summary: z.string().trim().max(1000).optional(),
  scheduledStartAt: z.string().datetime("Valid scheduledStartAt ISO timestamp required"),
  scheduledEndAt: z.string().datetime("Valid scheduledEndAt ISO timestamp required"),
  etaWindowStart: z.string().datetime().nullable().optional(),
  etaWindowEnd: z.string().datetime().nullable().optional(),
  initialNote: z.string().trim().max(1000).optional(),
  acknowledgeConflicts: z.boolean().optional(),
});

export async function GET(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const { searchParams } = new URL(request.url);
  const dateStr =
    searchParams.get("date") || getTodayDateStr(session.company.timezone);
  const status = searchParams.get("status") || "ALL";
  const technicianId = searchParams.get("technicianId") || "ALL";
  const search = searchParams.get("search") || "";
  const includeOverdueBeforeDate =
    searchParams.get("includeOverdue") !== "false";

  const [jobs, technicians, customers] = await Promise.all([
    listCompanyJobs(session.company.id, {
      dateStr: searchParams.get("date") === "ALL" ? undefined : dateStr,
      timezone: session.company.timezone,
      status,
      technicianId,
      search,
      includeOverdueBeforeDate,
    }),
    prisma.technician.findMany({
      where: { companyId: session.company.id },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    prisma.customer.findMany({
      where: { companyId: session.company.id },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({
    dateStr,
    timezone: session.company.timezone,
    jobs,
    technicians,
    customers,
  });
}

export async function POST(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = createJobSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid job payload." },
      { status: 400 }
    );
  }

  const result = await createDispatchJob(session.company.id, {
    customerId: parsed.data.customerId,
    technicianId: parsed.data.technicianId ?? null,
    title: parsed.data.title,
    tradeType: parsed.data.tradeType,
    priority: parsed.data.priority,
    serviceAddress: parsed.data.serviceAddress,
    summary: parsed.data.summary,
    scheduledStartAt: new Date(parsed.data.scheduledStartAt),
    scheduledEndAt: new Date(parsed.data.scheduledEndAt),
    etaWindowStart: parsed.data.etaWindowStart
      ? new Date(parsed.data.etaWindowStart)
      : undefined,
    etaWindowEnd: parsed.data.etaWindowEnd
      ? new Date(parsed.data.etaWindowEnd)
      : undefined,
    initialNote: parsed.data.initialNote,
    authorName: session.user.name,
    acknowledgeConflicts: parsed.data.acknowledgeConflicts,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code, conflicts: result.conflicts },
      { status: result.status }
    );
  }

  return NextResponse.json(
    { job: result.job, conflicts: result.conflicts },
    { status: 201 }
  );
}
