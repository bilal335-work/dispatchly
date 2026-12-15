import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Radio, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_COMPANY_SLUG, ensureDemoCompany } from "@/lib/demo-seed";
import { formatTimeRange } from "@/lib/format";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { JobStatusBadge, PriorityBadge } from "@/components/StatusBadge";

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
    <div className="min-h-screen bg-[#f4f5f3] text-[#161b18]">
      <header className="border-b border-[#d4d9d2] bg-[#ffffff]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 rounded-xs bg-[#c24914]"
              aria-hidden="true"
            />
            <span className="text-lg font-bold tracking-tight">Dispatchly</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-[#525b56]">
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hidden transition hover:text-[#161b18] sm:inline"
              >
                Sample customer link
              </Link>
            ) : null}
            <Link href="/login" className="transition hover:text-[#161b18]">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded border border-[#161b18] bg-[#161b18] px-3.5 py-1.5 text-[#ffffff] transition hover:bg-[#2b332e]"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <section className="grid gap-10 border-b border-[#d4d9d2] pb-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#c24914]">
              Plumbing, HVAC &amp; Maintenance Dispatch
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-[#161b18] sm:text-5xl">
              One live board for dispatchers, field techs, and waiting customers.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#525b56] sm:text-lg">
              Built for small service crews of 5 to 30 technicians. Assign today&apos;s
              calls by technician, catch double-bookings before a van rolls out, enforce
              job status steps on the server, and share a scoped ETA status link with the
              customer.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <DemoLoginButton
                label="Open demo dispatch board"
                className="inline-flex items-center justify-center rounded border border-[#c24914] bg-[#c24914] px-5 py-2.5 text-sm font-semibold text-[#ffffff] transition hover:bg-[#9f390d] disabled:opacity-60"
              />
              {featuredCustomerJob ? (
                <Link
                  href={`/status/${featuredCustomerJob.statusToken}`}
                  className="inline-flex items-center gap-2 rounded border border-[#d4d9d2] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#161b18] transition hover:bg-[#eaede9]"
                >
                  View sample customer link
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
              <Link
                href="/signup"
                className="inline-flex items-center px-2 py-2.5 text-sm font-semibold text-[#525b56] underline-offset-4 hover:text-[#161b18] hover:underline"
              >
                Register your shop
              </Link>
            </div>

            <div className="mt-10 space-y-3 border-t border-[#d4d9d2] pt-6 text-sm">
              <div className="flex items-start gap-2.5">
                <Radio className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
                <p className="text-[#525b56]">
                  <span className="font-semibold text-[#161b18]">
                    Server-Sent Events live sync:
                  </span>{" "}
                  status changes from the technician mobile view update the dispatcher
                  board and customer status link without refreshing.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#c24914]" />
                <p className="text-[#525b56]">
                  <span className="font-semibold text-[#161b18]">
                    Server-enforced transitions and conflict checks:
                  </span>{" "}
                  illegal state jumps return 422 errors, and overlapping assignments warn
                  the dispatcher with exact overlap minutes.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#161b18]" />
                <p className="text-[#525b56]">
                  <span className="font-semibold text-[#161b18]">
                    Scoped customer links:
                  </span>{" "}
                  each job gets a random status token showing only status, ETA window,
                  service address, and assigned van, with no internal notes exposed.
                </p>
              </div>
            </div>
          </div>

          <aside className="rounded-md border border-[#d4d9d2] bg-[#ffffff] lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#d4d9d2] bg-[#eaede9] px-4 py-3">
              <div>
                <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#9f390d]">
                  Fictional Demo Company
                </p>
                <h2 className="text-base font-bold text-[#161b18]">
                  {demoCompany?.name ?? "Alder Creek Plumbing & HVAC"}
                </h2>
              </div>
              <span className="font-mono-num rounded border border-[#d4d9d2] bg-[#ffffff] px-2 py-1 text-xs font-medium text-[#525b56]">
                {demoCompany?.technicians.length ?? 4} techs
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#d4d9d2] border-b border-[#d4d9d2] text-center">
              <div className="px-3 py-2.5">
                <p className="font-mono-num text-lg font-bold text-[#161b18]">
                  {demoCompany?.jobs.length ?? 0}
                </p>
                <p className="text-[11px] font-medium text-[#525b56]">Today&apos;s jobs</p>
              </div>
              <div className="px-3 py-2.5">
                <p className="font-mono-num text-lg font-bold text-[#166534]">
                  {activeJobs.length}
                </p>
                <p className="text-[11px] font-medium text-[#525b56]">Open / active</p>
              </div>
              <div className="px-3 py-2.5">
                <p className="font-mono-num text-lg font-bold text-[#161b18]">
                  {completedCount}
                </p>
                <p className="text-[11px] font-medium text-[#525b56]">Completed</p>
              </div>
            </div>

            <div className="divide-y divide-[#d4d9d2]">
              {(demoCompany?.jobs.slice(0, 5) ?? []).map((job) => (
                <div key={job.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-semibold text-[#525b56]">
                        {job.jobNumber}
                      </span>
                      <PriorityBadge priority={job.priority} />
                    </div>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#161b18]">
                    {job.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525b56]">
                    <span>
                      {job.customer.name}
                      {job.technician
                        ? ` - ${job.technician.name} (${job.technician.vanNumber})`
                        : " - Unassigned"}
                    </span>
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTimeRange(
                        job.scheduledStartAt,
                        job.scheduledEndAt,
                        demoCompany?.timezone ?? "America/Los_Angeles"
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#d4d9d2] bg-[#eaede9]/60 px-4 py-2.5 text-xs text-[#525b56]">
              Demo data is seeded in SQLite with fictional customers and technicians.
            </div>
          </aside>
        </section>

        <section className="mt-10">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#525b56]">
            Three views tied to one job record
          </h2>
          <div className="mt-4 overflow-hidden rounded-md border border-[#d4d9d2] bg-[#ffffff]">
            <div className="grid divide-y divide-[#d4d9d2] md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="p-5">
                <p className="font-mono-num text-xs font-semibold text-[#c24914]">
                  /board
                </p>
                <h3 className="mt-1 text-base font-bold text-[#161b18]">
                  Dispatcher Board
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525b56]">
                  Column-by-technician schedule for today, unassigned intake queue,
                  overlap warnings when assigning, internal notes, and live status sync.
                </p>
              </div>
              <div className="p-5">
                <p className="font-mono-num text-xs font-semibold text-[#c24914]">
                  /tech
                </p>
                <h3 className="mt-1 text-base font-bold text-[#161b18]">
                  Technician Mobile View
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525b56]">
                  One-handed route list with full-width status buttons, gate and lockbox
                  notes, customer tap-to-call, and quick field note entry.
                </p>
              </div>
              <div className="p-5">
                <p className="font-mono-num text-xs font-semibold text-[#c24914]">
                  /status/[token]
                </p>
                <h3 className="mt-1 text-base font-bold text-[#161b18]">
                  Customer ETA Link
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525b56]">
                  Token-scoped public page showing live job progress, arrival window,
                  and technician van number without fake map animations.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
