import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";

const updateTechSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  specialty: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  vanNumber: z.string().trim().max(30).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const { id } = await context.params;
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = updateTechSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid technician update." },
      { status: 400 }
    );
  }

  const existing = await prisma.technician.findFirst({
    where: { id, companyId: session.company.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Technician not found." },
      { status: 404 }
    );
  }

  const technician = await prisma.technician.update({
    where: { id: existing.id },
    data: parsed.data,
  });

  return NextResponse.json({ technician });
}
