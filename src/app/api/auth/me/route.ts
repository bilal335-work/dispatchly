import { NextResponse } from "next/server";
import { requireCompanySession } from "@/lib/api-helpers";

export async function GET() {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

  return NextResponse.json({
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
    },
    company: session.company,
  });
}
