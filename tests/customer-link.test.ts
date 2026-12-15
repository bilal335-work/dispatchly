import { describe, expect, it } from "vitest";
import {
  generateStatusToken,
  toPublicCustomerJobView,
} from "@/lib/dispatch/customer-link";

describe("customer status link scoping", () => {
  it("generates distinct URL-safe tokens", () => {
    const a = generateStatusToken();
    const b = generateStatusToken();
    expect(a.length).toBeGreaterThanOrEqual(24);
    expect(a).not.toBe(b);
    expect(/^[A-Za-z0-9_-]+$/.test(a)).toBe(true);
  });

  it("whitelists public job fields and omits internal dispatch data", () => {
    const rawJobWithExtra = {
      id: "internal-job-id",
      companyId: "internal-company-id",
      customerId: "internal-customer-id",
      summary: "Internal dispatch summary",
      notes: [{ body: "Secret gate note" }],
      customer: {
        name: "Cedar Street Bakery",
        phone: "(503) 555-0161",
        email: "private@bakery.example",
      },
      jobNumber: "JOB-105",
      title: "Unit heater no-heat call",
      tradeType: "HVAC",
      status: "EN_ROUTE",
      serviceAddress: "5120 NE Lombard St, Portland, OR 97218",
      scheduledStartAt: new Date("2026-12-15T18:00:00.000Z"),
      scheduledEndAt: new Date("2026-12-15T19:30:00.000Z"),
      etaWindowStart: null,
      etaWindowEnd: null,
      enRouteAt: new Date("2026-12-15T17:45:00.000Z"),
      arrivedAt: null,
      completedAt: null,
      updatedAt: new Date("2026-12-15T17:45:00.000Z"),
      company: {
        name: "Alder Creek Plumbing & HVAC",
        phone: "(503) 555-0148",
        timezone: "America/Los_Angeles",
      },
      technician: {
        name: "Tanya Okafor",
        specialty: "HVAC Lead",
        vanNumber: "Van 07",
      },
    };

    const view = toPublicCustomerJobView(rawJobWithExtra);

    expect(view.jobNumber).toBe("JOB-105");
    expect(view.statusLabel).toBe("En route");
    expect(view.etaWindowStart).toBe("2026-12-15T18:00:00.000Z");
    expect(view.etaWindowEnd).toBe("2026-12-15T19:30:00.000Z");
    expect(view.technician).toEqual({
      name: "Tanya Okafor",
      specialty: "HVAC Lead",
      vanNumber: "Van 07",
    });

    const record = view as unknown as Record<string, unknown>;
    expect(record.notes).toBeUndefined();
    expect(record.customer).toBeUndefined();
    expect(record.summary).toBeUndefined();
    expect(record.companyId).toBeUndefined();
    expect(record.customerId).toBeUndefined();
    expect(record.id).toBeUndefined();
  });
});
