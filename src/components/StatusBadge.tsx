import { STATUS_LABELS, isJobStatus } from "@/lib/dispatch/state-machine";

export const STATUS_BAR_BG: Record<string, string> = {
  SCHEDULED: "bg-[#182a3d]",
  EN_ROUTE: "bg-[#55687a]",
  ON_SITE: "bg-[#2f7a52]",
  COMPLETED: "bg-[#71859a]",
  NEEDS_FOLLOW_UP: "bg-[#c2410c]",
};

const DOT_STYLES: Record<string, string> = {
  SCHEDULED: "bg-[#182a3d]",
  EN_ROUTE: "bg-[#55687a]",
  ON_SITE: "bg-[#2f7a52]",
  COMPLETED: "bg-[#71859a]",
  NEEDS_FOLLOW_UP: "bg-[#c2410c]",
};

const TEXT_STYLES: Record<string, string> = {
  SCHEDULED: "text-[#182a3d]",
  EN_ROUTE: "text-[#55687a]",
  ON_SITE: "text-[#2f7a52]",
  COMPLETED: "text-[#55687a]",
  NEEDS_FOLLOW_UP: "text-[#9a3412]",
};

/* Status is a plain word with a small dot, not a pill. */
export function JobStatusBadge({ status }: { status: string }) {
  const label = isJobStatus(status) ? STATUS_LABELS[status] : status;
  const dotCls = DOT_STYLES[status] ?? "bg-[#182a3d]";
  const textCls = TEXT_STYLES[status] ?? "text-[#182a3d]";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] font-medium ${textCls}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/* Urgency is one plain orange word, shown once. */
export function PriorityBadge({ priority }: { priority: string }) {
  if (priority !== "URGENT") return null;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-[#9a3412]">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#c2410c]" aria-hidden="true" />
      Urgent
    </span>
  );
}

export type LiveConnectionState = "live" | "reconnecting" | "polling";

export function LiveIndicator({
  state,
  lastUpdatedLabel,
}: {
  state: LiveConnectionState;
  lastUpdatedLabel?: string;
  dark?: boolean;
}) {
  const label =
    state === "live"
      ? "Live"
      : state === "reconnecting"
        ? "Reconnecting"
        : "Polling";

  const dotCls =
    state === "live"
      ? "bg-[#2f7a52]"
      : state === "reconnecting"
        ? "bg-[#c2410c]"
        : "bg-[#71859a]";

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#55687a]"
      title="Realtime board updates via Server-Sent Events"
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
      {lastUpdatedLabel ? (
        <span className="tabular-nums text-[#71859a]">{lastUpdatedLabel}</span>
      ) : null}
    </span>
  );
}
