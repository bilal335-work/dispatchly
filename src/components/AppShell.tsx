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
    <div className="min-h-screen bg-[#f4f5f3] text-[#161b18]">
      <header className="sticky top-0 z-30 border-b border-[#d4d9d2] bg-[#ffffff]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/board" className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-xs bg-[#c24914]"
                aria-hidden="true"
              />
              <span className="text-base font-bold tracking-tight text-[#161b18]">
                Dispatchly
              </span>
            </Link>
            <span className="text-[#d4d9d2]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-[#161b18]">
              {company.name}
            </span>
            {company.isDemo ? (
              <span className="whitespace-nowrap rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900">
                Demo data
              </span>
            ) : null}
          </div>

          <nav className="flex flex-wrap items-center gap-1" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#161b18] text-[#ffffff]"
                      : "text-[#525b56] hover:bg-[#eaede9] hover:text-[#161b18]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-[#525b56] md:inline">
              {userName}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 rounded border border-[#d4d9d2] bg-[#ffffff] px-2.5 py-1.5 text-xs font-semibold text-[#161b18] transition hover:bg-[#eaede9] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {children}
      </main>
    </div>
  );
}
