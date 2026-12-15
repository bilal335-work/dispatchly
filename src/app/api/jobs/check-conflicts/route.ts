import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { checkConflictsForCompany } from "@/lib/dispatch/service";

const checkSchema = z.object({
  technicianId: z.string().nullable().optional(),
  scheduledStartAt: z.string().datetime(),
  scheduledEndAt: z.string().datetime(),
  excludeJobId: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = checkSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid conflict check input." },
      { status: 400 }
    );
  }

  const conflicts = await checkConflictsForCompany(session.company.id, {
    technicianId: parsed.data.technicianId,
    scheduledStartAt: new Date(parsed.data.scheduledStartAt),
    scheduledEndAt: new Date(parsed.data.scheduledEndAt),
    excludeJobId: parsed.data.excludeJobId,
  });

  return NextResponse.json({ conflicts });
}
