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
      className="bg-[#e6ebef] p-3.5 text-xs text-[#182a3d]"
      role="alert"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c2410c]" />
        <div className="flex-1">
          <p className="font-semibold text-[#182a3d]">
            Schedule conflict warning: {conflicts.length} overlapping job
            {conflicts.length === 1 ? "" : "s"} for this technician
          </p>
          <ul className="mt-1.5 divide-y divide-[#d7dfe6] bg-[#fbfcfd]">
            {conflicts.map((conflict) => (
              <li key={conflict.jobId} className="px-2.5 py-1.5">
                <span className="tabular-nums font-semibold text-[#182a3d]">
                  {conflict.jobNumber}
                </span>{" "}
                - {conflict.customerName} ({conflict.title})
                <div className="tabular-nums text-[11px] font-semibold text-[#9a3412]">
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
          <label className="mt-2.5 flex cursor-pointer items-center gap-2 font-medium text-[#182a3d]">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => onAcknowledgeChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded-md border-[#b9c6d1] accent-[#c2410c]"
            />
            <span>Acknowledge overlap and assign anyway</span>
          </label>
        </div>
      </div>
    </div>
  );
}
