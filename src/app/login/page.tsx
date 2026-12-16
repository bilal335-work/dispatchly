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
    <div className="min-h-screen bg-[#eef1f4] text-[#182a3d]">
      <header className="border-b border-[#d7dfe6] text-[#182a3d]">
        <div className="mx-auto flex max-w-[1100px] h-14 items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={22} variant="dark" />
            <span className="text-[18px] font-semibold leading-none text-[#182a3d]">
              Dispatchly
            </span>
          </Link>
          <Link
            href="/"
            className="text-[13px] font-medium text-[#55687a] hover:text-[#182a3d]"
          >
            Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1100px]">
        <div className="mx-auto w-full max-w-md px-4 py-10 lg:py-16">
          <LoginForm
            demoEmail={DEMO_OWNER_EMAIL}
            demoPassword={DEMO_OWNER_PASSWORD}
          />
        </div>
      </div>
    </div>
  );
}
