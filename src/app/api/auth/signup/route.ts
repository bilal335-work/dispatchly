import { NextResponse } from "next/server";
import { z } from "zod";
import { parseJsonBody } from "@/lib/api-helpers";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";

const signupSchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(80),
  email: z.string().trim().email("Enter a valid email address").max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  companyName: z.string().trim().min(2, "Company name is required").max(100),
  trade: z.string().trim().min(2).max(60).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(200).optional(),
  timezone: z.string().trim().min(3).max(60).optional(),
});

function slugifyCompanyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "dispatch-shop";
}

export async function POST(request: Request) {
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = signupSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid signup input." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return NextResponse.json(
      { error: "An account with that email already exists." },
      { status: 409 }
    );
  }

  const baseSlug = slugifyCompanyName(parsed.data.companyName);
  let slug = baseSlug;
  let suffix = 2;
  while (await prisma.company.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const user = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash,
      role: "OWNER",
      company: {
        create: {
          name: parsed.data.companyName,
          slug,
          trade: parsed.data.trade || "Plumbing & HVAC",
          phone: parsed.data.phone || "",
          address: parsed.data.address || "",
          timezone: parsed.data.timezone || "America/Los_Angeles",
          isDemo: false,
        },
      },
    },
    include: { company: true },
  });

  await setSessionCookie(user.id, user.role);

  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      company: user.company,
    },
    { status: 201 }
  );
}
