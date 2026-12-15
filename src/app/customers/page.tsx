import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/AppShell";
import { CustomersClient } from "@/components/CustomersClient";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const user = await getSessionUser();
  if (!user || !user.company) {
    redirect("/login");
  }

  const customers = await prisma.customer.findMany({
    where: { companyId: user.company.id },
    include: { _count: { select: { jobs: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <AppShell company={user.company} userName={user.name}>
      <CustomersClient initialCustomers={customers} />
    </AppShell>
  );
}
