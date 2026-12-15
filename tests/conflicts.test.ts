import { describe, expect, it } from "vitest";
import {
  type ExistingJobForConflict,
  findTechnicianConflicts,
} from "@/lib/dispatch/conflicts";

function d(hhmm: string): Date {
  return new Date(`2026-12-15T${hhmm}:00.000Z`);
}

const sampleJobs: ExistingJobForConflict[] = [
  {
    id: "j1",
    jobNumber: "JOB-101",
    title: "Hydro-jet grease trap",
    technicianId: "tech-1",
    status: "SCHEDULED",
    scheduledStartAt: d("09:00"),
    scheduledEndAt: d("10:30"),
    customerName: "Cedar Street Bakery",
  },
  {
    id: "j2",
    jobNumber: "JOB-102",
    title: "Completed morning flush",
    technicianId: "tech-1",
    status: "COMPLETED",
    scheduledStartAt: d("07:00"),
    scheduledEndAt: d("08:00"),
    customerName: "Laurelhurst Dental",
  },
  {
    id: "j3",
    jobNumber: "JOB-103",
    title: "Unit heater check",
    technicianId: "tech-2",
    status: "EN_ROUTE",
    scheduledStartAt: d("10:00"),
    scheduledEndAt: d("11:30"),
    customerName: "Fremont Auto Repair",
  },
];

describe("technician schedule conflict detection", () => {
  it("detects overlapping jobs for the same technician with overlap minutes", () => {
    const conflicts = findTechnicianConflicts(
      {
        technicianId: "tech-1",
        scheduledStartAt: d("10:00"),
        scheduledEndAt: d("11:00"),
      },
      sampleJobs
    );

    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.jobNumber).toBe("JOB-101");
    expect(conflicts[0]?.overlapMinutes).toBe(30);
  });

  it("allows touching endpoints without flagging a conflict", () => {
    const after = findTechnicianConflicts(
      {
        technicianId: "tech-1",
        scheduledStartAt: d("10:30"),
        scheduledEndAt: d("11:30"),
      },
      sampleJobs
    );
    expect(after).toHaveLength(0);

    const before = findTechnicianConflicts(
      {
        technicianId: "tech-1",
        scheduledStartAt: d("08:00"),
        scheduledEndAt: d("09:00"),
      },
      sampleJobs
    );
    expect(before).toHaveLength(0);
  });

  it("ignores unassigned candidates, excluded job IDs, and completed jobs by default", () => {
    expect(
      findTechnicianConflicts(
        {
          technicianId: null,
          scheduledStartAt: d("09:00"),
          scheduledEndAt: d("10:00"),
        },
        sampleJobs
      )
    ).toEqual([]);

    expect(
      findTechnicianConflicts(
        {
          technicianId: "tech-1",
          scheduledStartAt: d("09:00"),
          scheduledEndAt: d("10:30"),
          excludeJobId: "j1",
        },
        sampleJobs
      )
    ).toEqual([]);

    expect(
      findTechnicianConflicts(
        {
          technicianId: "tech-1",
          scheduledStartAt: d("07:15"),
          scheduledEndAt: d("07:45"),
        },
        sampleJobs
      )
    ).toEqual([]);

    expect(
      findTechnicianConflicts(
        {
          technicianId: "tech-1",
          scheduledStartAt: d("07:15"),
          scheduledEndAt: d("07:45"),
        },
        sampleJobs,
        { includeCompleted: true }
      )
    ).toHaveLength(1);
  });
});
