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
    <div className="min-h-screen bg-[#dde5ec] text-[#0d2138]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-[#f7fafc] focus:px-3 focus:py-2 focus:text-[13px] focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Mobile top band */}
      <header className="sticky top-0 z-30 bg-[#081a30] text-[#edf3f8] lg:hidden">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5">
          <Link href="/board" className="flex shrink-0 items-center gap-2">
            <Logo size={22} variant="dark" />
            <span className="font-cond text-[19px] font-bold uppercase tracking-wide">
              Dispatchly
            </span>
          </Link>
          {company.isDemo ? (
            <span className="shrink-0 whitespace-nowrap border border-[#d9480f] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#edf3f8]">
              Demo data
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#33506e] bg-[#0d2748] px-2.5 py-1.5 text-[12px] font-semibold transition hover:bg-[#16345a] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5 text-[#9db4ca]" aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
        <nav
          className="flex items-stretch gap-0 overflow-x-auto border-t border-[#16345a] px-1"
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
                    ? "bg-[#0d2748] font-bold text-[#edf3f8] shadow-[inset_0_-3px_0_#d9480f]"
                    : "font-medium text-[#9db4ca]"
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col bg-[#081a30] text-[#edf3f8] lg:flex">
        <div className="border-b border-[#16345a] px-5 pb-5 pt-6">
          <Link href="/board" className="flex items-center gap-2.5">
            <Logo size={28} variant="dark" />
            <span className="font-cond text-[26px] font-bold uppercase leading-none tracking-wide">
              Dispatchly
            </span>
          </Link>
          <p className="mt-4 text-[13px] font-semibold leading-snug text-[#edf3f8]">
            {company.name}
          </p>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9db4ca]">
            Control desk
          </p>
          {company.isDemo ? (
            <span className="mt-3 inline-block border border-[#d9480f] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              Demo data
            </span>
          ) : null}
        </div>

        <nav className="relative flex-1 px-3 py-5" aria-label="Primary">
          <span
            className="absolute bottom-8 left-[27px] top-8 w-px bg-[#33506e]"
            aria-hidden="true"
          />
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
                    className={`flex items-center gap-3 rounded-[2px] px-2.5 py-2.5 text-[14px] transition-colors ${
                      active
                        ? "bg-[#0d2748] font-bold text-[#edf3f8]"
                        : "font-medium text-[#9db4ca] hover:bg-[#0d2748]/60 hover:text-[#edf3f8]"
                    }`}
                  >
                    <span
                      className={`relative z-10 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                        active
                          ? "border-[#d9480f] bg-[#d9480f]"
                          : "border-[#33506e] bg-[#081a30]"
                      }`}
                      aria-hidden="true"
                    >
                      <Icon
                        className={`h-2.5 w-2.5 ${active ? "text-white" : "text-[#9db4ca]"}`}
                      />
                    </span>
                    <span>{item.label}</span>
                    {active ? (
                      <span className="ml-auto h-2 w-2 bg-[#d9480f]" aria-hidden="true" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-[#16345a] px-5 py-4">
          <p className="truncate text-[12px] font-semibold uppercase tracking-[0.12em] text-[#9db4ca]">
            {userName}
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#33506e] bg-[#0d2748] px-3 py-2 text-[13px] font-semibold transition hover:bg-[#16345a] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5 text-[#9db4ca]" aria-hidden="true" />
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
