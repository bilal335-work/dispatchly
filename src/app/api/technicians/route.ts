import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";

const createTechSchema = z.object({
  name: z.string().trim().min(2, "Technician name is required").max(80),
  specialty: z.string().trim().min(2).max(80).default("Field Technician"),
  phone: z.string().trim().max(40).default(""),
  vanNumber: z.string().trim().max(30).default(""),
});

export async function GET() {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const technicians = await prisma.technician.findMany({
    where: { companyId: session.company.id },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });

  return NextResponse.json({ technicians });
}

export async function POST(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = createTechSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid technician input." },
      { status: 400 }
    );
  }

  const technician = await prisma.technician.create({
    data: {
      companyId: session.company.id,
      name: parsed.data.name,
      specialty: parsed.data.specialty,
      phone: parsed.data.phone,
      vanNumber: parsed.data.vanNumber,
      isActive: true,
    },
  });

  return NextResponse.json({ technician }, { status: 201 });
}
