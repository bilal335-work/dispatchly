import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toPublicCustomerJobView } from "@/lib/dispatch/customer-link";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 8) {
    return NextResponse.json(
      { error: "Invalid status link token." },
      { status: 404 }
    );
  }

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
    return NextResponse.json(
      { error: "Status link not found or expired." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    job: toPublicCustomerJobView(job),
  });
}
