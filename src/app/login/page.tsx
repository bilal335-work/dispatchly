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
    <div className="min-h-screen bg-[#dde5ec] text-[#0d2138]">
      <header className="border-b border-[#1c3858] bg-[#081a30] text-[#edf3f8]">
        <div className="mx-auto flex max-w-[1100px] h-14 items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={22} variant="dark" />
            <span className="font-cond text-[22px] font-bold uppercase leading-none tracking-wide text-[#edf3f8]">
              Dispatchly
            </span>
          </Link>
          <Link
            href="/"
            className="text-[11px] uppercase tracking-wider text-[#9db4ca] hover:text-[#edf3f8]"
          >
            Back to home
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1100px] lg:min-h-[calc(100vh-57px)] lg:grid-cols-2">
        <aside className="hidden bg-[#081a30] px-10 py-12 text-[#edf3f8] lg:flex lg:flex-col">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9db4ca]">
              Control desk
            </p>
            <p className="font-cond mt-3 text-[44px] font-bold uppercase leading-[0.95] tracking-wide">
              Every van,
              <br />
              every job,
              <br />
              one board.
            </p>
          </div>
          <ol className="relative mt-20 space-y-6 border-l-2 border-[#33506e] pl-6 text-[13px] leading-relaxed text-[#c3d2de]">
            <li className="relative">
              <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-[#edf3f8] bg-[#081a30]" aria-hidden="true" />
              <span className="font-bold text-[#edf3f8]">Board.</span> Technician
              lanes, overdue and unassigned work first.
            </li>
            <li className="relative">
              <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-[#edf3f8] bg-[#081a30]" aria-hidden="true" />
              <span className="font-bold text-[#edf3f8]">Van.</span> One-handed
              stop queue that updates the board live.
            </li>
            <li className="relative">
              <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-[#d9480f] bg-[#d9480f]" aria-hidden="true" />
              <span className="font-bold text-[#edf3f8]">Customer.</span> A scoped
              ETA link, no internal notes.
            </li>
          </ol>
        </aside>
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
