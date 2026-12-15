import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { listCompanyJobs } from "@/lib/dispatch/service";
import { getTodayDateStr } from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { TechMobileClient } from "@/components/TechMobileClient";

export const dynamic = "force-dynamic";

export default async function TechPage({
  searchParams,
}: {
  searchParams: Promise<{ techId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !user.company) {
    redirect("/login");
  }

  const company = user.company;
  const dateStr = getTodayDateStr(company.timezone);
  const { techId } = await searchParams;

  const [jobs, technicians] = await Promise.all([
    listCompanyJobs(company.id, {
      dateStr,
      timezone: company.timezone,
      includeOverdueBeforeDate: true,
    }),
    prisma.technician.findMany({
      where: { companyId: company.id },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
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

  const activeTechs = technicians.filter((t) => t.isActive);
  const initialTechId =
    activeTechs.find((t) => t.id === techId)?.id ?? activeTechs[0]?.id ?? "";

  return (
    <AppShell company={company} userName={user.name}>
      <TechMobileClient
        company={company}
        dateStr={dateStr}
        initialJobs={serializedJobs}
        initialTechnicians={technicians}
        initialTechId={initialTechId}
      />
    </AppShell>
  );
}
