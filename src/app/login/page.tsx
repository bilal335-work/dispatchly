import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DEMO_OWNER_EMAIL, DEMO_OWNER_PASSWORD } from "@/lib/demo-seed";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/board");
  }

  return (
    <div className="min-h-screen bg-[#f4f5f3] px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-xs bg-[#c24914]" aria-hidden="true" />
            <span className="text-base font-bold tracking-tight text-[#161b18]">
              Dispatchly
            </span>
          </Link>
          <Link href="/" className="text-xs font-medium text-[#525b56] hover:text-[#161b18]">
            Back to home
          </Link>
        </div>

        <LoginForm
          demoEmail={DEMO_OWNER_EMAIL}
          demoPassword={DEMO_OWNER_PASSWORD}
        />
      </div>
    </div>
  );
}
