"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  LogOut,
  Settings,
  Smartphone,
  Users,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import type { DispatchCompany } from "@/lib/types";
import { Logo } from "@/components/Logo";

const NAV_ITEMS = [
  { href: "/board", label: "Board", icon: ClipboardList },
  { href: "/tech", label: "Tech View", icon: Smartphone },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/team", label: "Team", icon: Wrench },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  company,
  userName,
  children,
}: {
  company: DispatchCompany;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#e9ebee] text-[#1a222c]">
      <header className="sticky top-0 z-30 border-b border-[#2a3441] bg-[#161d25] text-[#eef1f4]">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-x-4 gap-y-0 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5 py-2.5">
            <Link href="/board" className="flex shrink-0 items-center gap-2">
              <Logo size={22} variant="dark" />
              <span className="text-[14px] font-bold tracking-tight text-[#eef1f4]">
                Dispatchly
              </span>
            </Link>
            <span className="hidden text-[#465362] sm:inline" aria-hidden="true">
              /
            </span>
            <span className="hidden truncate text-[13px] font-medium text-[#eef1f4] sm:inline">
              {company.name}
            </span>
            {company.isDemo ? (
              <span className="font-mono-num shrink-0 whitespace-nowrap border border-[#d94f16] bg-[#d94f16]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#eef1f4]">
                Demo data
              </span>
            ) : null}
          </div>

          <nav
            className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-[#26303d] lg:order-2 lg:w-auto lg:border-t-0"
            aria-label="Primary"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2.5 text-[13px] transition ${
                    active
                      ? "border-[#d94f16] font-semibold text-[#eef1f4]"
                      : "border-transparent font-medium text-[#93a1af] hover:text-[#eef1f4]"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active ? "text-[#d94f16]" : "text-[#93a1af]"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="order-2 flex items-center gap-3 py-2 lg:order-3">
            <span className="font-mono-num hidden text-[11px] uppercase tracking-wider text-[#93a1af] sm:inline">
              {userName}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#323e4d] bg-[#1e2733] px-2.5 py-1 text-[12px] font-medium text-[#eef1f4] transition hover:border-[#aeb6c0] hover:bg-[#263140] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5 text-[#93a1af]" />
              <span>{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1480px] px-3 py-4 sm:px-5">
        {children}
      </main>
    </div>
  );
}
