import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody, requireCompanySession } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";

const createCustomerSchema = z.object({
  name: z.string().trim().min(2, "Customer name is required").max(120),
  contactName: z.string().trim().max(80).default(""),
  phone: z.string().trim().max(40).default(""),
  email: z.union([z.string().trim().email("Enter a valid email"), z.literal("")]).default(""),
  serviceAddress: z.string().trim().min(5, "Service address is required").max(220),
  accessNotes: z.string().trim().max(400).default(""),
});

export async function GET(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim();

  const customers = await prisma.customer.findMany({
    where: {
      companyId: session.company.id,
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { contactName: { contains: search } },
              { serviceAddress: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    },
    include: {
      _count: { select: { jobs: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ customers });
}

export async function POST(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = createCustomerSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid customer input." },
      { status: 400 }
    );
  }

  const customer = await prisma.customer.create({
    data: {
      companyId: session.company.id,
      ...parsed.data,
    },
    include: {
      _count: { select: { jobs: true } },
    },
  });

  return NextResponse.json({ customer }, { status: 201 });
}
