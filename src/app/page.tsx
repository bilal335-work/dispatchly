import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Radio, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_COMPANY_SLUG, ensureDemoCompany } from "@/lib/demo-seed";
import { formatTimeRange } from "@/lib/format";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import {
  JobStatusBadge,
  PriorityBadge,
  STATUS_TICK_COLORS,
} from "@/components/StatusBadge";
import { Logo } from "@/components/Logo";
import { SplitFlapWord } from "@/components/SplitFlapWord";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDemoCompany();

  const demoCompany = await prisma.company.findUnique({
    where: { slug: DEMO_COMPANY_SLUG },
    include: {
      technicians: {
        where: { isActive: true },
        orderBy: { name: "asc" },
      },
      jobs: {
        include: {
          customer: { select: { name: true } },
          technician: { select: { name: true, vanNumber: true } },
        },
        orderBy: { scheduledStartAt: "asc" },
      },
    },
  });

  const featuredCustomerJob =
    demoCompany?.jobs.find((j) => j.status === "EN_ROUTE") ??
    demoCompany?.jobs[0] ??
    null;

  const activeJobs =
    demoCompany?.jobs.filter((j) => j.status !== "COMPLETED") ?? [];
  const completedCount =
    demoCompany?.jobs.filter((j) => j.status === "COMPLETED").length ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#e9ebee] text-[#1a222c]">
      <header className="border-b border-[#2a3441] bg-[#161d25] text-[#eef1f4]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo size={24} variant="dark" />
            <span className="text-[16px] font-bold tracking-tight text-[#eef1f4]">
              Dispatchly
            </span>
          </Link>
          <nav className="flex items-center gap-4 text-[13px] font-medium text-[#93a1af]">
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hidden transition hover:text-[#eef1f4] sm:inline"
              >
                Sample customer link
              </Link>
            ) : null}
            <Link href="/login" className="transition hover:text-[#eef1f4]">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-[2px] border border-[#3c4a5b] bg-[#1e2733] px-3 py-1.5 text-[12px] font-semibold text-[#eef1f4] transition hover:border-[#aeb6c0]"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <section className="grid gap-6 border border-[#c6ccd3] bg-[#ffffff] lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div>
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5a6572]">
                Plumbing, HVAC &amp; Maintenance Dispatch
              </p>
              <h1 className="mt-3 text-3xl font-bold leading-[1.1] tracking-tight text-[#1a222c] sm:text-4xl">
                <span className="sr-only">
                  One live dispatch board for every job, done without the phone
                  tag.
                </span>
                <span aria-hidden="true" className="block">
                  <span className="block">
                    One live dispatch board for every job,
                  </span>
                  <span className="my-2 block">
                    <SplitFlapWord />
                  </span>
                  <span className="block">without the phone tag.</span>
                </span>
              </h1>
              <p className="mt-3.5 max-w-[62ch] text-[14px] leading-relaxed text-[#5a6572]">
                Built for small service crews of 5 to 30 technicians, linking
                office desks, field vans, and waiting customers. Assign
                today&apos;s calls by technician lane, catch overlap conflicts
                before a van rolls, enforce status transitions on the server,
                and share a scoped ETA link with the customer.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <DemoLoginButton
                  label="Open demo dispatch board"
                  className="inline-flex items-center justify-center rounded-[2px] border border-[#d94f16] bg-[#d94f16] px-4 py-2.5 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#b53f0f] disabled:opacity-60"
                />
                {featuredCustomerJob ? (
                  <Link
                    href={`/status/${featuredCustomerJob.statusToken}`}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3.5 py-2.5 text-[13px] font-semibold text-[#1a222c] transition hover:bg-[#eef0f3]"
                  >
                    Sample customer link
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="mt-8 divide-y divide-[#c6ccd3] border-t border-[#c6ccd3] text-[12px]">
              <div className="flex items-start gap-2.5 py-2.5">
                <Radio className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1e7a4f]" />
                <p className="text-[#5a6572]">
                  <span className="font-semibold text-[#1a222c]">
                    Server-Sent Events sync:
                  </span>{" "}
                  technician mobile updates reflect on the board and customer link in
                  realtime.
                </p>
              </div>
              <div className="flex items-start gap-2.5 py-2.5">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d94f16]" />
                <p className="text-[#5a6572]">
                  <span className="font-semibold text-[#1a222c]">
                    Server transitions and overlap checks:
                  </span>{" "}
                  illegal state jumps return 422 and overlapping jobs warn with exact
                  overlap minutes.
                </p>
              </div>
              <div className="flex items-start gap-2.5 py-2.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1a222c]" />
                <p className="text-[#5a6572]">
                  <span className="font-semibold text-[#1a222c]">
                    Scoped customer links:
                  </span>{" "}
                  token URLs show status, ETA window, and van number with internal notes
                  stripped.
                </p>
              </div>
            </div>
          </div>

          <aside className="flex flex-col border-t border-[#c6ccd3] bg-[#ffffff] lg:col-span-6 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between border-b border-[#2a3441] bg-[#161d25] px-4 py-3 text-[#eef1f4]">
              <div>
                <p className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#d94f16]">
                  Fictional Demo Snapshot
                </p>
                <h2 className="text-[15px] font-bold text-[#eef1f4]">
                  {demoCompany?.name ?? "Alder Creek Plumbing & HVAC"}
                </h2>
              </div>
              <span className="font-mono-num border border-[#323e4d] bg-[#1e2733] px-2 py-1 text-[11px] font-medium text-[#eef1f4]">
                {demoCompany?.technicians.length ?? 4} lanes
              </span>
            </div>

            <div className="grid grid-cols-12 divide-x divide-[#c6ccd3] border-b border-[#c6ccd3] bg-[#eef0f3]">
              <div className="col-span-6 flex items-baseline justify-between px-4 py-3">
                <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
                  Jobs today
                </span>
                <span className="font-mono-num text-4xl font-light leading-none text-[#1a222c]">
                  {demoCompany?.jobs.length ?? 0}
                </span>
              </div>
              <div className="col-span-3 flex flex-col justify-between px-3 py-2.5">
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#5a6572]">
                  Active
                </span>
                <span className="font-mono-num text-xl font-light text-[#2563a8]">
                  {activeJobs.length}
                </span>
              </div>
              <div className="col-span-3 flex flex-col justify-between px-3 py-2.5">
                <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#5a6572]">
                  Done
                </span>
                <span className="font-mono-num text-xl font-light text-[#1e7a4f]">
                  {completedCount}
                </span>
              </div>
            </div>

            <div className="flex-1 divide-y divide-[#c6ccd3]">
              {(demoCompany?.jobs.slice(0, 6) ?? []).map((job) => {
                const tickCls =
                  STATUS_TICK_COLORS[job.status] ?? "border-l-[#5a6572]";
                return (
                  <div
                    key={job.id}
                    className={`border-l-[3px] ${tickCls} px-4 py-2.5`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] font-bold text-[#1a222c]">
                          {job.jobNumber}
                        </span>
                        <span className="font-mono-num inline-flex items-center gap-1 text-[11px] text-[#5a6572]">
                          <Clock className="h-3 w-3" />
                          {formatTimeRange(
                            job.scheduledStartAt,
                            job.scheduledEndAt,
                            demoCompany?.timezone ?? "America/Los_Angeles"
                          )}
                        </span>
                        <PriorityBadge priority={job.priority} />
                      </div>
                      <JobStatusBadge status={job.status} />
                    </div>
                    <p className="mt-1 truncate text-[13px] font-semibold text-[#1a222c]">
                      {job.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#5a6572]">
                      {job.customer.name}
                      {job.technician
                        ? ` · ${job.technician.name} (${job.technician.vanNumber})`
                        : " · Unassigned"}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="font-mono-num border-t border-[#c6ccd3] bg-[#eef0f3] px-4 py-2 text-[11px] text-[#5a6572]">
              Seeded in SQLite with fictional customers and technicians.
            </div>
          </aside>
        </section>

        <section className="mt-6 border border-[#c6ccd3] bg-[#ffffff]">
          <div className="border-b border-[#c6ccd3] bg-[#eef0f3] px-4 py-2.5">
            <h2 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
              Three Surfaces Tied to One Job Record
            </h2>
          </div>
          <div className="grid divide-y divide-[#c6ccd3] md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="p-5">
              <p className="font-mono-num text-[11px] font-semibold text-[#d94f16]">
                /board
              </p>
              <h3 className="mt-1 text-[15px] font-bold text-[#1a222c]">
                Dispatcher Board
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5a6572]">
                Ruled technician lanes with hourly time axis, attention strip for
                overdue and unassigned jobs, overlap checks, and live SSE sync.
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono-num text-[11px] font-semibold text-[#d94f16]">
                /tech
              </p>
              <h3 className="mt-1 text-[15px] font-bold text-[#1a222c]">
                Technician Mobile View
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5a6572]">
                One-handed stop queue with 52px primary status buttons, gate and
                lockbox notes, tap-to-call, and field note entry.
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono-num text-[11px] font-semibold text-[#d94f16]">
                /status/[token]
              </p>
              <h3 className="mt-1 text-[15px] font-bold text-[#1a222c]">
                Customer ETA Link
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5a6572]">
                Token-scoped public page displaying live job progress, arrival
                window, and assigned van without simulated map telemetry.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#2a3441] bg-[#161d25] text-[#eef1f4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-[12px] sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo size={20} variant="dark" />
            <span className="font-semibold text-[#eef1f4]">Dispatchly</span>
            <span className="font-mono-num text-[11px] text-[#93a1af]">
              Fictional demo data in local SQLite
            </span>
          </div>
          <div className="font-mono-num flex flex-wrap items-center gap-4 text-[11px] text-[#93a1af]">
            <Link href="/login" className="hover:text-[#eef1f4]">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-[#eef1f4]">
              Create account
            </Link>
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hover:text-[#eef1f4]"
              >
                Sample ETA link
              </Link>
            ) : null}
          </div>
        </div>
      </footer>
    </div>
  );
}
