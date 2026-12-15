import { NextResponse } from "next/server";
import { z } from "zod";
import { DateTime } from "luxon";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";

const updateCompanySchema = z.object({
  name: z.string().trim().min(2).max(100),
  trade: z.string().trim().min(2).max(60),
  phone: z.string().trim().max(40).default(""),
  address: z.string().trim().max(200).default(""),
  timezone: z.string().trim().min(3).max(60),
});

export async function GET() {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  return NextResponse.json({ company: session.company });
}

export async function PATCH(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = updateCompanySchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid company settings." },
      { status: 400 }
    );
  }

  if (!DateTime.now().setZone(parsed.data.timezone).isValid) {
    return NextResponse.json(
      { error: "Invalid IANA timezone identifier." },
      { status: 400 }
    );
  }

  const company = await prisma.company.update({
    where: { id: session.company.id },
    data: parsed.data,
  });

  return NextResponse.json({ company });
}
