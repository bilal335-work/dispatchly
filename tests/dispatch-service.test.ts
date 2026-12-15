import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  addDispatchJobNote,
  createDispatchJob,
  transitionDispatchJob,
  updateDispatchJob,
} from "@/lib/dispatch/service";

describe("dispatch service database integration", () => {
  let companyAId = "";
  let companyBId = "";
  let userAId = "";
  let userBId = "";
  let techAId = "";
  let customerAId = "";

  beforeAll(async () => {
    const hash = await hashPassword("test-password-123");
    const userA = await prisma.user.create({
      data: {
        email: `test-a-${Date.now()}@dispatchly.test`,
        name: "Test Owner A",
        passwordHash: hash,
        company: {
          create: {
            name: "Test Shop A",
            slug: `test-shop-a-${Date.now()}`,
            timezone: "America/Los_Angeles",
          },
        },
      },
      include: { company: true },
    });
    userAId = userA.id;
    companyAId = userA.company!.id;

    const userB = await prisma.user.create({
      data: {
        email: `test-b-${Date.now()}@dispatchly.test`,
        name: "Test Owner B",
        passwordHash: hash,
        company: {
          create: {
            name: "Test Shop B",
            slug: `test-shop-b-${Date.now()}`,
            timezone: "America/Los_Angeles",
          },
        },
      },
      include: { company: true },
    });
    userBId = userB.id;
    companyBId = userB.company!.id;

    const tech = await prisma.technician.create({
      data: {
        companyId: companyAId,
        name: "Test Tech One",
        specialty: "Plumbing",
        vanNumber: "Van 99",
      },
    });
    techAId = tech.id;

    const cust = await prisma.customer.create({
      data: {
        companyId: companyAId,
        name: "Test Customer",
        serviceAddress: "100 Main St, Portland, OR",
      },
    });
    customerAId = cust.id;
  });

  afterAll(async () => {
    if (userAId) await prisma.user.delete({ where: { id: userAId } });
    if (userBId) await prisma.user.delete({ where: { id: userBId } });
    await prisma.$disconnect();
  });

  it("enforces conflict checks, server state transitions, notes, and company isolation", async () => {
    const first = await createDispatchJob(companyAId, {
      customerId: customerAId,
      technicianId: techAId,
      title: "Valve replacement",
      tradeType: "Plumbing",
      priority: "NORMAL",
      scheduledStartAt: new Date("2026-12-16T17:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-16T18:30:00.000Z"),
      authorName: "Test Owner A",
    });

    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.job.jobNumber).toBe("JOB-101");

    // Overlapping job without acknowledgeConflicts returns 409
    const blocked = await createDispatchJob(companyAId, {
      customerId: customerAId,
      technicianId: techAId,
      title: "Overlapping drain call",
      tradeType: "Plumbing",
      priority: "URGENT",
      scheduledStartAt: new Date("2026-12-16T18:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-16T19:00:00.000Z"),
    });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.status).toBe(409);
      expect(blocked.conflicts).toHaveLength(1);
    }

    // Explicit acknowledgment allows creating the overlapping job
    const overridden = await createDispatchJob(companyAId, {
      customerId: customerAId,
      technicianId: techAId,
      title: "Overlapping drain call",
      tradeType: "Plumbing",
      priority: "URGENT",
      scheduledStartAt: new Date("2026-12-16T18:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-16T19:00:00.000Z"),
      acknowledgeConflicts: true,
    });
    expect(overridden.ok).toBe(true);

    // Illegal transition from SCHEDULED -> COMPLETED is rejected with 422
    const illegal = await transitionDispatchJob(companyAId, first.job.id, {
      toStatus: "COMPLETED",
      authorName: "Test Owner A",
    });
    expect(illegal.ok).toBe(false);
    if (!illegal.ok) {
      expect(illegal.status).toBe(422);
      expect(illegal.code).toBe("ILLEGAL_TRANSITION");
    }

    // Valid chain: SCHEDULED -> EN_ROUTE -> ON_SITE -> COMPLETED
    const step1 = await transitionDispatchJob(companyAId, first.job.id, {
      toStatus: "EN_ROUTE",
      authorName: "Test Tech One",
      authorRole: "TECHNICIAN",
    });
    expect(step1.ok).toBe(true);

    const step2 = await transitionDispatchJob(companyAId, first.job.id, {
      toStatus: "ON_SITE",
      authorName: "Test Tech One",
      authorRole: "TECHNICIAN",
    });
    expect(step2.ok).toBe(true);

    const step3 = await transitionDispatchJob(companyAId, first.job.id, {
      toStatus: "COMPLETED",
      note: "Replaced 3/4-inch ball valve and tested at 60 psi.",
      authorName: "Test Tech One",
      authorRole: "TECHNICIAN",
    });
    expect(step3.ok).toBe(true);

    // Cross-company isolation: company B cannot update, transition, or add notes
    const crossUpdate = await updateDispatchJob(companyBId, first.job.id, {
      title: "Hijacked",
    });
    expect(crossUpdate.ok).toBe(false);
    if (!crossUpdate.ok) expect(crossUpdate.status).toBe(404);

    const crossNote = await addDispatchJobNote(companyBId, first.job.id, {
      body: "Unauthorized note",
      authorName: "Intruder",
      authorRole: "DISPATCHER",
    });
    expect(crossNote.ok).toBe(false);
  });
});
