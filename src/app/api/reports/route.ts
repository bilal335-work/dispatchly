import { NextResponse } from "next/server";
import { requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { computeDispatchReport } from "@/lib/dispatch/reports";

export async function GET() {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const [jobs, technicians] = await Promise.all([
    prisma.job.findMany({
      where: { companyId: session.company.id },
      include: {
        customer: { select: { name: true } },
        technician: { select: { name: true } },
      },
      orderBy: { scheduledStartAt: "asc" },
    }),
    prisma.technician.findMany({
      where: { companyId: session.company.id, isActive: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const report = computeDispatchReport(
    jobs.map((job) => ({
      id: job.id,
      jobNumber: job.jobNumber,
      title: job.title,
      status: job.status,
      priority: job.priority,
      customerName: job.customer.name,
      serviceAddress: job.serviceAddress,
      technicianId: job.technicianId,
      technicianName: job.technician?.name ?? null,
      scheduledStartAt: job.scheduledStartAt,
      scheduledEndAt: job.scheduledEndAt,
      arrivedAt: job.arrivedAt,
      completedAt: job.completedAt,
    })),
    technicians.map((tech) => ({
      id: tech.id,
      name: tech.name,
      specialty: tech.specialty,
      vanNumber: tech.vanNumber,
    })),
    session.company.timezone,
    new Date()
  );

  return NextResponse.json({
    timezone: session.company.timezone,
    report,
  });
}
