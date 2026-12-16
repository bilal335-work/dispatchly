import Link from "next/link";
import { ArrowRight, CheckCircle2, Radio, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_COMPANY_SLUG, ensureDemoCompany } from "@/lib/demo-seed";
import { formatTimeRange } from "@/lib/format";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { JobStatusBadge, PriorityBadge } from "@/components/StatusBadge";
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
    <div className="flex min-h-screen flex-col bg-[#dde5ec] text-[#0d2138]">
      <header className="bg-[#081a30] text-[#edf3f8]">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo size={26} variant="dark" />
            <span className="font-cond text-[24px] font-bold uppercase leading-none tracking-wide">
              Dispatchly
            </span>
          </Link>
          <nav className="flex items-center gap-4 whitespace-nowrap text-[13px] font-semibold text-[#9db4ca]" aria-label="Account">
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hidden transition hover:text-[#edf3f8] sm:inline"
              >
                Sample customer link
              </Link>
            ) : null}
            <Link href="/login" className="transition hover:text-[#edf3f8]">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-[2px] border border-[#33506e] bg-[#0d2748] px-3 py-1.5 text-[12px] font-bold text-[#edf3f8] transition hover:bg-[#16345a]"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero: control desk signage */}
        <section className="bg-[#081a30] text-[#edf3f8]">
          <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-12 lg:pb-16 lg:pt-14">
            <div className="lg:col-span-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9db4ca]">
                Plumbing, HVAC and maintenance dispatch
              </p>
              <h1 className="font-cond mt-4 text-[52px] font-bold uppercase leading-[0.95] tracking-tight sm:text-[72px] lg:text-[88px]">
                <span className="sr-only">
                  One live dispatch board for every job, done without the phone
                  tag.
                </span>
                <span aria-hidden="true" className="block">
                  <span className="block">One live board</span>
                  <span className="block">for every job,</span>
                  <span className="my-2 block text-[0.62em]">
                    <SplitFlapWord />
                  </span>
                  <span className="block">without phone tag.</span>
                </span>
              </h1>
              <p className="mt-6 max-w-[58ch] text-[15px] leading-relaxed text-[#c3d2de]">
                Built for small service crews of 5 to 30 technicians, linking
                office desks, field vans and waiting customers. Assign
                today&apos;s calls by technician lane, catch overlap conflicts
                before a van rolls, and share a scoped ETA link with the
                customer.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <DemoLoginButton
                  label="Open demo dispatch board"
                  className="inline-flex items-center justify-center rounded-[2px] border border-[#d9480f] bg-[#d9480f] px-5 py-3 text-[14px] font-bold text-white transition hover:bg-[#b93c0b] disabled:opacity-60"
                />
                {featuredCustomerJob ? (
                  <Link
                    href={`/status/${featuredCustomerJob.statusToken}`}
                    className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#33506e] px-4 py-3 text-[14px] font-bold text-[#edf3f8] transition hover:bg-[#0d2748]"
                  >
                    Sample customer link
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-10 lg:col-span-4">
              <div aria-hidden="true" className="hidden lg:block">
                <div className="flex items-center">
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-[#edf3f8]" />
                  <span className="h-0.5 flex-1 bg-[#33506e]" />
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-[#edf3f8]" />
                  <span className="h-0.5 flex-1 bg-[#33506e]" />
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-[#d9480f] bg-[#d9480f]" />
                </div>
                <div className="mt-2.5 flex justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-[#9db4ca]">
                  <span>Board</span>
                  <span>Van</span>
                  <span>Customer</span>
                </div>
                <p className="mt-6 max-w-[34ch] text-[13px] leading-relaxed text-[#9db4ca]">
                  One status change travels the whole route. The dispatcher,
                  the technician and the customer read the same job.
                </p>
              </div>
              <ul className="divide-y divide-[#16345a] border-y border-[#16345a] text-[13px] leading-relaxed">
                <li className="flex items-start gap-3 py-3.5">
                  <Radio className="mt-0.5 h-4 w-4 shrink-0 text-[#9db4ca]" aria-hidden="true" />
                  <p className="text-[#c3d2de]">
                    <span className="font-bold text-[#edf3f8]">Live sync.</span>{" "}
                    Technician updates land on the board and the customer link
                    in realtime.
                  </p>
                </li>
                <li className="flex items-start gap-3 py-3.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#d9480f]" aria-hidden="true" />
                  <p className="text-[#c3d2de]">
                    <span className="font-bold text-[#edf3f8]">Conflicts caught early.</span>{" "}
                    Overlapping jobs warn with exact overlap minutes, illegal
                    status jumps are refused by the server.
                  </p>
                </li>
                <li className="flex items-start gap-3 py-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#9db4ca]" aria-hidden="true" />
                  <p className="text-[#c3d2de]">
                    <span className="font-bold text-[#edf3f8]">Scoped customer links.</span>{" "}
                    Status, ETA window and van number, internal notes stripped.
                  </p>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Demo departure board artefact */}
        <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:py-14" aria-label="Demo dispatch board snapshot">
          <div className="border border-[#7f9ab0] bg-[#f7fafc]">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#081a30] px-4 py-3.5 text-[#edf3f8] sm:px-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d9480f]">
                  Fictional demo snapshot
                </p>
                <h2 className="font-cond mt-0.5 text-[26px] font-bold uppercase leading-none tracking-wide">
                  {demoCompany?.name ?? "Alder Creek Plumbing & HVAC"}
                </h2>
              </div>
              <span className="font-mono-num border border-[#33506e] bg-[#0d2748] px-2.5 py-1.5 text-[12px] font-semibold">
                {demoCompany?.technicians.length ?? 4} lanes
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#b4c5d4] border-b border-[#b4c5d4] bg-[#e2eaf1]">
              <div className="flex items-baseline justify-between gap-2 px-4 py-3 sm:px-5">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4d6379]">
                  Jobs today
                </span>
                <span className="font-mono-num text-4xl font-semibold leading-none">
                  {demoCompany?.jobs.length ?? 0}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 px-4 py-3 sm:px-5">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4d6379]">
                  Active
                </span>
                <span className="font-mono-num text-4xl font-semibold leading-none text-[#175f9e]">
                  {activeJobs.length}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 px-4 py-3 sm:px-5">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4d6379]">
                  Done
                </span>
                <span className="font-mono-num text-4xl font-semibold leading-none text-[#14704a]">
                  {completedCount}
                </span>
              </div>
            </div>

            <div className="divide-y divide-[#b4c5d4]">
              {(demoCompany?.jobs.slice(0, 6) ?? []).map((job, index) => (
                <div
                  key={job.id}
                  className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-5 ${
                    index % 2 === 1 ? "bg-[#e9eff4]" : "bg-[#f7fafc]"
                  }`}
                >
                  <span className="font-mono-num row-span-2 text-[15px] font-semibold leading-tight text-[#0d2138] sm:text-[17px]">
                    {formatTimeRange(
                      job.scheduledStartAt,
                      job.scheduledEndAt,
                      demoCompany?.timezone ?? "America/Los_Angeles"
                    )}
                  </span>
                  <p className="min-w-0 truncate text-[14px] font-bold">
                    {job.title}
                    <span className="ml-2 align-middle">
                      <PriorityBadge priority={job.priority} />
                    </span>
                  </p>
                  <JobStatusBadge status={job.status} />
                  <p className="min-w-0 truncate text-[12px] text-[#4d6379]">
                    <span className="font-mono-num font-semibold text-[#0d2138]">
                      {job.jobNumber}
                    </span>{" "}
                    {job.customer.name}
                    {job.technician
                      ? ` · ${job.technician.name} (${job.technician.vanNumber})`
                      : " · Unassigned"}
                  </p>
                  <span aria-hidden="true" />
                </div>
              ))}
            </div>

            <p className="border-t border-[#b4c5d4] bg-[#e2eaf1] px-4 py-2.5 text-[12px] text-[#4d6379] sm:px-5">
              Seeded in SQLite with fictional customers and technicians. This
              is sample data, not a real company.
            </p>
          </div>

          {/* Three surfaces as stops on one route */}
          <div className="mt-14">
            <h2 className="font-cond text-[32px] font-bold uppercase leading-none tracking-wide sm:text-[40px]">
              One job record, three stops
            </h2>
            <div className="relative mt-8">
              <span
                className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-[#7f9ab0] md:left-0 md:right-0 md:top-[9px] md:bottom-auto md:h-0.5 md:w-auto"
                aria-hidden="true"
              />
              <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
                <li className="pl-10 md:pl-0 md:pt-10">
                  <span className="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0d2138] bg-[#dde5ec] md:top-0" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[#0d2138]" />
                  </span>
                  <p className="font-mono-num text-[12px] font-semibold text-[#4d6379]">/board</p>
                  <h3 className="font-cond mt-1 text-[24px] font-bold uppercase leading-none tracking-wide">
                    Dispatcher board
                  </h3>
                  <p className="mt-2 max-w-[42ch] text-[13px] leading-relaxed text-[#4d6379]">
                    Technician lanes on an hourly time axis, attention strip
                    for overdue and unassigned jobs, overlap checks, live
                    sync.
                  </p>
                </li>
                <li className="pl-10 md:pl-0 md:pt-10">
                  <span className="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0d2138] bg-[#dde5ec] md:left-1/3 md:top-0" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[#0d2138]" />
                  </span>
                  <p className="font-mono-num text-[12px] font-semibold text-[#4d6379]">/tech</p>
                  <h3 className="font-cond mt-1 text-[24px] font-bold uppercase leading-none tracking-wide">
                    Technician mobile view
                  </h3>
                  <p className="mt-2 max-w-[42ch] text-[13px] leading-relaxed text-[#4d6379]">
                    One-handed stop queue, big status buttons, gate and
                    lockbox notes, tap to call, field note entry.
                  </p>
                </li>
                <li className="pl-10 md:pl-0 md:pt-10">
                  <span className="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#d9480f] bg-[#dde5ec] md:left-2/3 md:top-0" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[#d9480f]" />
                  </span>
                  <p className="font-mono-num text-[12px] font-semibold text-[#4d6379]">/status/[token]</p>
                  <h3 className="font-cond mt-1 text-[24px] font-bold uppercase leading-none tracking-wide">
                    Customer ETA link
                  </h3>
                  <p className="mt-2 max-w-[42ch] text-[13px] leading-relaxed text-[#4d6379]">
                    Token-scoped public page with live job progress, arrival
                    window and assigned van. No simulated map telemetry.
                  </p>
                </li>
              </ol>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#081a30] text-[#edf3f8]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-5 text-[12px] sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo size={20} variant="dark" />
            <span className="font-cond text-[18px] font-bold uppercase tracking-wide">
              Dispatchly
            </span>
            <span className="text-[#9db4ca]">
              Fictional demo data in local SQLite
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold text-[#9db4ca]">
            <Link href="/login" className="hover:text-[#edf3f8]">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-[#edf3f8]">
              Create account
            </Link>
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hover:text-[#edf3f8]"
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
