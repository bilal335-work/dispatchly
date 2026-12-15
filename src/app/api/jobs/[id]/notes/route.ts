import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { addDispatchJobNote } from "@/lib/dispatch/service";

const noteSchema = z.object({
  body: z.string().trim().min(1, "Note cannot be empty").max(1000),
  authorName: z.string().trim().max(80).optional(),
  authorRole: z.enum(["DISPATCHER", "TECHNICIAN"]).default("DISPATCHER"),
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

  const parsed = noteSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid note payload." },
      { status: 400 }
    );
  }

  const result = await addDispatchJobNote(session.company.id, id, {
    body: parsed.data.body,
    authorName: parsed.data.authorName || session.user.name,
    authorRole: parsed.data.authorRole,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: result.status }
    );
  }

  return NextResponse.json({ note: result.note }, { status: 201 });
}
