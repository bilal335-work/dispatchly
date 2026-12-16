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
  { href: "/tech", label: "Tech view", icon: Smartphone },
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
    <div className="min-h-screen bg-[#eef1f4] text-[#182a3d]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-[#fbfcfd] focus:px-3 focus:py-2 focus:text-[13px] focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Mobile top band */}
      <header className="sticky top-0 z-30 border-b border-[#d7dfe6] bg-[#fbfcfd] text-[#182a3d] lg:hidden">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5">
          <Link href="/board" className="flex shrink-0 items-center gap-2">
            <Logo size={22} variant="dark" />
            <span className="text-[17px] font-semibold ">
              Dispatchly
            </span>
          </Link>
          {company.isDemo ? (
            <span className="shrink-0 whitespace-nowrap text-[12px] text-[#55687a]">
              Demo data
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#55687a] transition hover:bg-[#e6ebef] hover:text-[#182a3d] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5 text-[#55687a]" aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
        <nav
          className="flex items-stretch gap-0 overflow-x-auto border-t border-[#d7dfe6] px-1"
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
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2.5 text-[13px] ${
                  active
                    ? "bg-[#e6ebef] font-semibold text-[#182a3d] shadow-[inset_0_-2px_0_#182a3d]"
                    : "font-medium text-[#55687a]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Desktop control rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-[#d7dfe6] bg-[#e6ebef] text-[#182a3d] lg:flex">
        <div className="border-b border-[#d7dfe6] px-5 pb-5 pt-6">
          <Link href="/board" className="flex items-center gap-2.5">
            <Logo size={28} variant="dark" />
            <span className="text-[20px] font-semibold leading-none ">
              Dispatchly
            </span>
          </Link>
          <p className="mt-4 text-[13px] font-semibold leading-snug text-[#182a3d]">
            {company.name}
          </p>
          {company.isDemo ? (
            <span className="mt-2 block text-[12px] text-[#55687a]">
              Demo data
            </span>
          ) : null}
        </div>

        <nav className="relative flex-1 px-3 py-5" aria-label="Primary">
          <ul className="relative space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-md px-2.5 py-2.5 text-[14px] transition-colors ${
                      active
                        ? "bg-[#fbfcfd] font-semibold text-[#182a3d]"
                        : "font-medium text-[#55687a] hover:bg-[#fbfcfd]/70 hover:text-[#182a3d]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#55687a]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-[#d7dfe6] px-5 py-4">
          <p className="truncate text-[12px] font-semibold text-[#55687a]">
            {userName}
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] font-medium text-[#55687a] transition hover:bg-[#fbfcfd] hover:text-[#182a3d] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5 text-[#55687a]" aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </aside>

      <main id="main-content" className="px-3 py-4 sm:px-5 lg:ml-56 lg:px-6 lg:py-6">
        {children}
      </main>
    </div>
  );
}
