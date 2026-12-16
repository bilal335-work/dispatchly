import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
    <div className="flex min-h-screen flex-col bg-[#eef1f4] text-[#182a3d]">
      <header>
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo size={24} variant="dark" />
            <span className="text-[18px] font-semibold leading-none">
              Dispatchly
            </span>
          </Link>
          <nav
            className="flex items-center gap-5 whitespace-nowrap text-[13px] font-medium text-[#55687a]"
            aria-label="Account"
          >
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hidden transition hover:text-[#182a3d] sm:inline"
              >
                Sample customer link
              </Link>
            ) : null}
            <Link href="/login" className="transition hover:text-[#182a3d]">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-[#182a3d] px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#22394f]"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[1120px] px-4 pb-12 pt-10 sm:px-6 lg:pb-16 lg:pt-16">
          <h1 className="text-[44px] font-semibold leading-[1.04] tracking-tight sm:text-[64px] lg:text-[76px]">
            <span className="sr-only">
              One live dispatch board for every job, done without the phone
              tag.
            </span>
            <span aria-hidden="true">
              <span className="block">One live board</span>
              <span className="block">for every job,</span>
              <span className="block">
                <SplitFlapWord />
              </span>
              <span className="block">without phone tag.</span>
            </span>
          </h1>
          <p className="mt-6 max-w-[58ch] text-[16px] leading-relaxed text-[#55687a]">
            Dispatchly is for small plumbing, HVAC and maintenance crews.
            Assign today&apos;s calls by technician, catch overlaps before a
            van rolls, and give the customer a link that shows where their
            job stands.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <DemoLoginButton
              label="Open the demo board"
              className="inline-flex items-center justify-center rounded-md bg-[#182a3d] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[#22394f] disabled:opacity-60"
            />
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-3 text-[14px] font-medium text-[#182a3d] transition hover:bg-[#e6ebef]"
              >
                Sample customer link
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
          <p className="mt-4 text-[13px] text-[#71859a]">
            The demo uses fictional customers and technicians.
          </p>
        </section>

        <section
          className="mx-auto max-w-[1120px] px-4 pb-14 sm:px-6"
          aria-label="Demo dispatch board snapshot"
        >
          <div className="bg-[#fbfcfd] px-4 py-5 sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2 className="text-[20px] font-semibold leading-tight">
                {demoCompany?.name ?? "Alder Creek Plumbing & HVAC"}
              </h2>
              <p className="tabular-nums text-[13px] text-[#55687a]">
                {demoCompany?.jobs.length ?? 0} jobs today ·{" "}
                {activeJobs.length} open · {completedCount} done ·{" "}
                {demoCompany?.technicians.length ?? 4} technicians
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#d7dfe6] border-y border-[#d7dfe6]">
              {(demoCompany?.jobs.slice(0, 6) ?? []).map((job) => (
                <div
                  key={job.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-3.5 sm:grid-cols-[150px_minmax(0,1fr)_auto] max-sm:grid-cols-1"
                >
                  <span className="tabular-nums order-1 text-[13px] text-[#55687a]">
                    {formatTimeRange(
                      job.scheduledStartAt,
                      job.scheduledEndAt,
                      demoCompany?.timezone ?? "America/Los_Angeles"
                    )}
                  </span>
                  <div className="order-2 min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="truncate text-[15px] font-medium">
                        {job.title}
                      </span>
                      <PriorityBadge priority={job.priority} />
                    </p>
                    <p className="mt-0.5 truncate text-[13px] text-[#55687a]">
                      <span className="tabular-nums">{job.jobNumber}</span>
                      {" · "}
                      {job.customer.name}
                      {job.technician
                        ? ` · ${job.technician.name} (${job.technician.vanNumber})`
                        : " · Unassigned"}
                    </p>
                  </div>
                  <span className="order-3">
                    <JobStatusBadge status={job.status} />
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-[13px] text-[#71859a]">
              Sample data in local SQLite, not a real company.
            </p>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            <div>
              <h3 className="text-[16px] font-semibold">Dispatcher board</h3>
              <p className="mt-2 max-w-[42ch] text-[14px] leading-relaxed text-[#55687a]">
                Jobs by technician and time, overdue and unassigned work in
                plain sight, overlap checks before assignment.
              </p>
            </div>
            <div>
              <h3 className="text-[16px] font-semibold">
                Technician mobile view
              </h3>
              <p className="mt-2 max-w-[42ch] text-[14px] leading-relaxed text-[#55687a]">
                The day&apos;s stops in order, big status buttons, gate notes
                and tap to call.
              </p>
            </div>
            <div>
              <h3 className="text-[16px] font-semibold">Customer ETA link</h3>
              <p className="mt-2 max-w-[42ch] text-[14px] leading-relaxed text-[#55687a]">
                A scoped link with job progress, arrival window and van
                number. Internal notes stay internal.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#d7dfe6]">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-[13px] sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo size={20} variant="dark" />
            <span className="font-semibold">Dispatchly</span>
            <span className="text-[#71859a]">Fictional demo data</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium text-[#55687a]">
            <Link href="/login" className="hover:text-[#182a3d]">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-[#182a3d]">
              Create account
            </Link>
            {featuredCustomerJob ? (
              <Link
                href={`/status/${featuredCustomerJob.statusToken}`}
                className="hover:text-[#182a3d]"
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
