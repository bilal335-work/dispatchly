import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DEMO_OWNER_EMAIL, DEMO_OWNER_PASSWORD } from "@/lib/demo-seed";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/board");
  }

  return (
    <div className="min-h-screen bg-[#e9ebee] text-[#1a222c]">
      <header className="border-b border-[#2a3441] bg-[#161d25] text-[#eef1f4]">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={22} variant="dark" />
            <span className="text-[15px] font-bold tracking-tight text-[#eef1f4]">
              Dispatchly
            </span>
          </Link>
          <Link
            href="/"
            className="font-mono-num text-[11px] uppercase tracking-wider text-[#93a1af] hover:text-[#eef1f4]"
          >
            Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-md px-4 py-10">
        <LoginForm
          demoEmail={DEMO_OWNER_EMAIL}
          demoPassword={DEMO_OWNER_PASSWORD}
        />
      </div>
    </div>
  );
}
