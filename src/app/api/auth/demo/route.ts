import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_OWNER_EMAIL, ensureDemoCompany } from "@/lib/demo-seed";

export async function POST() {
  await ensureDemoCompany();

  const demoUser = await prisma.user.findUnique({
    where: { email: DEMO_OWNER_EMAIL },
    include: { company: true },
  });

  if (!demoUser || !demoUser.company) {
    return NextResponse.json(
      { error: "Demo company could not be loaded." },
      { status: 500 }
    );
  }

  await setSessionCookie(demoUser.id, demoUser.role);

  return NextResponse.json({
    user: {
      id: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
      role: demoUser.role,
    },
    company: demoUser.company,
  });
}
