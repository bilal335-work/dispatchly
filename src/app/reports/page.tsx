import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeDispatchReport } from "@/lib/dispatch/reports";
import { AppShell } from "@/components/AppShell";
import { ReportsClient } from "@/components/ReportsClient";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await getSessionUser();
  if (!user || !user.company) {
    redirect("/login");
  }

  const company = user.company;

  const [jobs, technicians] = await Promise.all([
    prisma.job.findMany({
      where: { companyId: company.id },
      include: {
        customer: { select: { name: true } },
        technician: { select: { name: true } },
      },
      orderBy: { scheduledStartAt: "asc" },
    }),
    prisma.technician.findMany({
      where: { companyId: company.id, isActive: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const initialReport = computeDispatchReport(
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
    technicians.map((t) => ({
      id: t.id,
      name: t.name,
      specialty: t.specialty,
      vanNumber: t.vanNumber,
    })),
    company.timezone,
    new Date()
  );

  return (
    <AppShell company={company} userName={user.name}>
      <ReportsClient timezone={company.timezone} initialReport={initialReport} />
    </AppShell>
  );
}
