import { describe, expect, it } from "vitest";
import {
  JOB_STATUSES,
  buildTransitionUpdates,
  canTransitionJobStatus,
  getAllowedNextStatuses,
  validateJobTransition,
} from "@/lib/dispatch/state-machine";

describe("job lifecycle state machine", () => {
  it("allows valid forward and recovery transitions", () => {
    expect(canTransitionJobStatus("SCHEDULED", "EN_ROUTE")).toBe(true);
    expect(canTransitionJobStatus("EN_ROUTE", "ON_SITE")).toBe(true);
    expect(canTransitionJobStatus("EN_ROUTE", "SCHEDULED")).toBe(true);
    expect(canTransitionJobStatus("EN_ROUTE", "NEEDS_FOLLOW_UP")).toBe(true);
    expect(canTransitionJobStatus("ON_SITE", "COMPLETED")).toBe(true);
    expect(canTransitionJobStatus("ON_SITE", "NEEDS_FOLLOW_UP")).toBe(true);
    expect(canTransitionJobStatus("NEEDS_FOLLOW_UP", "SCHEDULED")).toBe(true);
    expect(canTransitionJobStatus("NEEDS_FOLLOW_UP", "EN_ROUTE")).toBe(true);
  });

  it("rejects illegal jumps and transitions out of COMPLETED", () => {
    expect(validateJobTransition("SCHEDULED", "COMPLETED").ok).toBe(false);
    expect(validateJobTransition("SCHEDULED", "ON_SITE").ok).toBe(false);
    expect(validateJobTransition("SCHEDULED", "NEEDS_FOLLOW_UP").ok).toBe(false);

    for (const target of JOB_STATUSES) {
      const result = validateJobTransition("COMPLETED", target);
      expect(result.ok).toBe(false);
    }
    expect(getAllowedNextStatuses("COMPLETED")).toEqual([]);
  });

  it("rejects same-status transitions and unknown statuses", () => {
    const same = validateJobTransition("ON_SITE", "ON_SITE");
    expect(same.ok).toBe(false);
    if (!same.ok) {
      expect(same.error).toContain("already in status");
    }

    expect(validateJobTransition("UNKNOWN", "EN_ROUTE").ok).toBe(false);
    expect(validateJobTransition("SCHEDULED", "CANCELLED").ok).toBe(false);
  });

  it("builds timestamp and ETA window updates on transition", () => {
    const now = new Date("2026-12-15T16:00:00.000Z");

    const toEnRoute = buildTransitionUpdates("SCHEDULED", "EN_ROUTE", now);
    expect(toEnRoute.status).toBe("EN_ROUTE");
    expect(toEnRoute.enRouteAt?.toISOString()).toBe("2026-12-15T16:00:00.000Z");
    expect(toEnRoute.etaWindowStart?.toISOString()).toBe("2026-12-15T16:00:00.000Z");
    expect(toEnRoute.etaWindowEnd?.toISOString()).toBe("2026-12-15T16:30:00.000Z");

    const existingStart = new Date("2026-12-15T17:00:00.000Z");
    const existingEnd = new Date("2026-12-15T18:00:00.000Z");
    const keepEta = buildTransitionUpdates("SCHEDULED", "EN_ROUTE", now, {
      etaWindowStart: existingStart,
      etaWindowEnd: existingEnd,
    });
    expect(keepEta.etaWindowStart).toBeUndefined();
    expect(keepEta.etaWindowEnd).toBeUndefined();

    const toOnSite = buildTransitionUpdates("EN_ROUTE", "ON_SITE", now);
    expect(toOnSite.arrivedAt?.toISOString()).toBe("2026-12-15T16:00:00.000Z");

    const toDone = buildTransitionUpdates("ON_SITE", "COMPLETED", now);
    expect(toDone.completedAt?.toISOString()).toBe("2026-12-15T16:00:00.000Z");

    const backToScheduled = buildTransitionUpdates("EN_ROUTE", "SCHEDULED", now);
    expect(backToScheduled.enRouteAt).toBeNull();
  });
});
