import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { listCompanyJobs } from "@/lib/dispatch/service";
import { getTodayDateStr } from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { DispatchBoardClient } from "@/components/DispatchBoardClient";

export const dynamic = "force-dynamic";

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !user.company) {
    redirect("/login");
  }

  const company = user.company;
  const dateStr = getTodayDateStr(company.timezone);
  const { jobId } = await searchParams;

  const [jobs, technicians, customers] = await Promise.all([
    listCompanyJobs(company.id, {
      dateStr,
      timezone: company.timezone,
      includeOverdueBeforeDate: true,
    }),
    prisma.technician.findMany({
      where: { companyId: company.id },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    prisma.customer.findMany({
      where: { companyId: company.id },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedJobs = jobs.map((j) => ({
    ...j,
    scheduledStartAt: j.scheduledStartAt.toISOString(),
    scheduledEndAt: j.scheduledEndAt.toISOString(),
    etaWindowStart: j.etaWindowStart?.toISOString() ?? null,
    etaWindowEnd: j.etaWindowEnd?.toISOString() ?? null,
    enRouteAt: j.enRouteAt?.toISOString() ?? null,
    arrivedAt: j.arrivedAt?.toISOString() ?? null,
    completedAt: j.completedAt?.toISOString() ?? null,
    createdAt: j.createdAt.toISOString(),
    updatedAt: j.updatedAt.toISOString(),
    notes: j.notes.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })),
  }));

  return (
    <AppShell company={company} userName={user.name}>
      <DispatchBoardClient
        company={company}
        initialDateStr={dateStr}
        initialJobs={serializedJobs}
        initialTechnicians={technicians}
        initialCustomers={customers}
        initialSelectedJobId={jobId}
      />
    </AppShell>
  );
}
