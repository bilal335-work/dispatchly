import { describe, expect, it } from "vitest";
import {
  type ReportJobInput,
  computeDispatchReport,
  isJobOverdue,
} from "@/lib/dispatch/reports";

describe("dispatch reports", () => {
  const tz = "America/Los_Angeles";
  // 2026-12-15 13:00 PST = 21:00 UTC
  const now = new Date("2026-12-15T21:00:00.000Z");

  const techs = [
    { id: "t1", name: "Marco Bellini", specialty: "Plumbing", vanNumber: "Van 04" },
    { id: "t2", name: "Tanya Okafor", specialty: "HVAC", vanNumber: "Van 07" },
  ];

  const jobs: ReportJobInput[] = [
    {
      id: "1",
      jobNumber: "JOB-101",
      title: "Completed morning call",
      status: "COMPLETED",
      priority: "NORMAL",
      customerName: "Cedar Street Bakery",
      serviceAddress: "2814 NE Cedar St",
      technicianId: "t1",
      technicianName: "Marco Bellini",
      scheduledStartAt: new Date("2026-12-15T16:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-15T17:00:00.000Z"),
      arrivedAt: new Date("2026-12-15T16:05:00.000Z"),
      completedAt: new Date("2026-12-15T16:55:00.000Z"), // 50 min
    },
    {
      id: "2",
      jobNumber: "JOB-102",
      title: "Completed midday call",
      status: "COMPLETED",
      priority: "NORMAL",
      customerName: "Laurelhurst Dental",
      serviceAddress: "3302 SE Cesar Chavez Blvd",
      technicianId: "t2",
      technicianName: "Tanya Okafor",
      scheduledStartAt: new Date("2026-12-15T17:30:00.000Z"),
      scheduledEndAt: new Date("2026-12-15T18:30:00.000Z"),
      arrivedAt: new Date("2026-12-15T17:35:00.000Z"),
      completedAt: new Date("2026-12-15T18:05:00.000Z"), // 30 min
    },
    {
      id: "3",
      jobNumber: "JOB-103",
      title: "Overdue en-route job",
      status: "EN_ROUTE",
      priority: "URGENT",
      customerName: "Willamette Roasters",
      serviceAddress: "712 NW Flanders St",
      technicianId: "t2",
      technicianName: "Tanya Okafor",
      scheduledStartAt: new Date("2026-12-15T19:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-15T20:15:00.000Z"), // 45 min overdue
      arrivedAt: null,
      completedAt: null,
    },
    {
      id: "4",
      jobNumber: "JOB-104",
      title: "Upcoming afternoon job",
      status: "SCHEDULED",
      priority: "NORMAL",
      customerName: "Benny & Carla Watts",
      serviceAddress: "905 SE 39th Ave",
      technicianId: "t1",
      technicianName: "Marco Bellini",
      scheduledStartAt: new Date("2026-12-15T22:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-15T23:00:00.000Z"),
      arrivedAt: null,
      completedAt: null,
    },
  ];

  it("flags uncompleted jobs past end or unstarted scheduled jobs past start as overdue", () => {
    expect(isJobOverdue(jobs[0]!, now)).toBe(false);
    expect(isJobOverdue(jobs[2]!, now)).toBe(true);
    expect(isJobOverdue(jobs[3]!, now)).toBe(false);
  });

  it("computes completed count, average time on site, and overdue list", () => {
    const summary = computeDispatchReport(jobs, techs, tz, now);

    expect(summary.dateStr).toBe("2026-12-15");
    expect(summary.totalToday).toBe(4);
    expect(summary.completedToday).toBe(2);
    expect(summary.averageTimeOnSiteMinutes).toBe(40);
    expect(summary.overdueCount).toBe(1);
    expect(summary.overdueJobs[0]?.jobNumber).toBe("JOB-103");
    expect(summary.overdueJobs[0]?.overdueMinutes).toBe(45);
    expect(summary.byStatus.COMPLETED).toBe(2);
    expect(summary.byStatus.EN_ROUTE).toBe(1);
    expect(summary.byStatus.SCHEDULED).toBe(1);
    expect(summary.byTechnician).toHaveLength(2);
  });
});
