import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { toPublicCustomerJobView } from "@/lib/dispatch/customer-link";
import { CustomerStatusClient } from "@/components/CustomerStatusClient";

export const dynamic = "force-dynamic";

export default async function PublicStatusPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const job = await prisma.job.findUnique({
    where: { statusToken: token },
    include: {
      company: {
        select: {
          name: true,
          phone: true,
          timezone: true,
        },
      },
      technician: {
        select: {
          name: true,
          specialty: true,
          vanNumber: true,
        },
      },
    },
  });

  if (!job) {
    notFound();
  }

  return (
    <CustomerStatusClient
      token={token}
      initialJob={toPublicCustomerJobView(job)}
    />
  );
}
