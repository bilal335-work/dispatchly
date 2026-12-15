import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function requireCompanySession() {
  const user = await getSessionUser();
  if (!user || !user.company) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  return {
    ok: true as const,
    user,
    company: user.company,
  };
}

export async function parseJsonBody<T = unknown>(
  request: Request
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  try {
    const data = (await request.json()) as T;
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      ),
    };
  }
}
