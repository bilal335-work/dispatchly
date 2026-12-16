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
      className="rounded-none border border-[#c6ccd3] border-l-4 border-l-[#d94f16] bg-[#eef0f3] p-3 text-xs text-[#1a222c]"
      role="alert"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#d94f16]" />
        <div className="flex-1">
          <p className="font-semibold text-[#1a222c]">
            Schedule conflict warning: {conflicts.length} overlapping job
            {conflicts.length === 1 ? "" : "s"} for this technician
          </p>
          <ul className="mt-1.5 divide-y divide-[#c6ccd3] border border-[#c6ccd3] bg-[#ffffff]">
            {conflicts.map((conflict) => (
              <li key={conflict.jobId} className="px-2.5 py-1.5">
                <span className="font-mono-num font-semibold text-[#1a222c]">
                  {conflict.jobNumber}
                </span>{" "}
                - {conflict.customerName} ({conflict.title})
                <div className="font-mono-num text-[11px] text-[#b53f0f]">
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
          <label className="mt-2.5 flex cursor-pointer items-center gap-2 font-medium text-[#1a222c]">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => onAcknowledgeChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded-none border-[#aeb6c0] accent-[#d94f16]"
            />
            <span>Acknowledge overlap and assign anyway</span>
          </label>
        </div>
      </div>
    </div>
  );
}
