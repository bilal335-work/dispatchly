import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { transitionDispatchJob } from "@/lib/dispatch/service";

const transitionSchema = z.object({
  toStatus: z.string().min(1, "Target status is required"),
  note: z.string().trim().max(1000).optional(),
  authorName: z.string().trim().max(80).optional(),
  authorRole: z.enum(["DISPATCHER", "TECHNICIAN"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const { id } = await context.params;
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = transitionSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status transition payload." },
      { status: 400 }
    );
  }

  const result = await transitionDispatchJob(session.company.id, id, {
    toStatus: parsed.data.toStatus,
    note: parsed.data.note,
    authorName: parsed.data.authorName || session.user.name,
    authorRole: parsed.data.authorRole ?? "DISPATCHER",
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: result.status }
    );
  }

  return NextResponse.json({ job: result.job });
}
