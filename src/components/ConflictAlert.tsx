"use client";

import { AlertTriangle } from "lucide-react";
import { formatTimeRange } from "@/lib/format";
import type { ConflictItem } from "@/lib/types";

export function ConflictAlert({
  conflicts,
  timezone,
  acknowledged,
  onAcknowledgeChange,
}: {
  conflicts: ConflictItem[];
  timezone: string;
  acknowledged: boolean;
  onAcknowledgeChange: (value: boolean) => void;
}) {
  if (conflicts.length === 0) return null;

  return (
    <div
      className="rounded border border-amber-400 bg-amber-50 p-3 text-xs text-amber-950"
      role="alert"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div className="flex-1">
          <p className="font-semibold">
            Schedule conflict warning: {conflicts.length} overlapping job
            {conflicts.length === 1 ? "" : "s"} for this technician
          </p>
          <ul className="mt-1.5 space-y-1">
            {conflicts.map((conflict) => (
              <li
                key={conflict.jobId}
                className="rounded border border-amber-200 bg-[#ffffff] px-2 py-1"
              >
                <span className="font-mono-num font-semibold">
                  {conflict.jobNumber}
                </span>{" "}
                - {conflict.customerName} ({conflict.title})
                <div className="font-mono-num text-[11px] text-amber-800">
                  {formatTimeRange(
                    conflict.scheduledStartAt,
                    conflict.scheduledEndAt,
                    timezone
                  )}{" "}
                  ({conflict.overlapMinutes} min overlap)
                </div>
              </li>
            ))}
          </ul>
          <label className="mt-2.5 flex cursor-pointer items-center gap-2 font-medium text-amber-950">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => onAcknowledgeChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-amber-600"
            />
            <span>Acknowledge overlap and assign anyway</span>
          </label>
        </div>
      </div>
    </div>
  );
}
