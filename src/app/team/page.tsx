import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/AppShell";
import { TeamClient } from "@/components/TeamClient";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const user = await getSessionUser();
  if (!user || !user.company) {
    redirect("/login");
  }

  const technicians = await prisma.technician.findMany({
    where: { companyId: user.company.id },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });

  return (
    <AppShell company={user.company} userName={user.name}>
      <TeamClient initialTechnicians={technicians} />
    </AppShell>
  );
}
