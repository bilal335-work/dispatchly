import { STATUS_LABELS, isJobStatus } from "@/lib/dispatch/state-machine";

export const STATUS_TICK_COLORS: Record<string, string> = {
  SCHEDULED: "border-l-[#5a6572]",
  EN_ROUTE: "border-l-[#2563a8]",
  ON_SITE: "border-l-[#1e7a4f]",
  COMPLETED: "border-l-[#aeb6c0]",
  NEEDS_FOLLOW_UP: "border-l-[#d94f16]",
};

export const STATUS_BAR_BG: Record<string, string> = {
  SCHEDULED: "bg-[#5a6572]",
  EN_ROUTE: "bg-[#2563a8]",
  ON_SITE: "bg-[#1e7a4f]",
  COMPLETED: "bg-[#aeb6c0]",
  NEEDS_FOLLOW_UP: "bg-[#d94f16]",
};

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: "border-[#c6ccd3] border-l-2 border-l-[#5a6572] bg-[#eef0f3] text-[#1a222c]",
  EN_ROUTE: "border-[#c6ccd3] border-l-2 border-l-[#2563a8] bg-[#ffffff] text-[#2563a8]",
  ON_SITE: "border-[#c6ccd3] border-l-2 border-l-[#1e7a4f] bg-[#ffffff] text-[#1e7a4f]",
  COMPLETED: "border-[#c6ccd3] border-l-2 border-l-[#aeb6c0] bg-[#eef0f3] text-[#5a6572]",
  NEEDS_FOLLOW_UP:
    "border-[#c6ccd3] border-l-2 border-l-[#d94f16] bg-[#ffffff] text-[#b53f0f]",
};

const DOT_STYLES: Record<string, string> = {
  SCHEDULED: "bg-[#5a6572]",
  EN_ROUTE: "bg-[#2563a8]",
  ON_SITE: "bg-[#1e7a4f]",
  COMPLETED: "bg-[#aeb6c0]",
  NEEDS_FOLLOW_UP: "bg-[#d94f16]",
};

export function JobStatusBadge({ status }: { status: string }) {
  const label = isJobStatus(status) ? STATUS_LABELS[status] : status;
  const cls =
    STATUS_STYLES[status] ??
    "border-[#c6ccd3] border-l-2 border-l-[#5a6572] bg-[#eef0f3] text-[#5a6572]";
  const dotCls = DOT_STYLES[status] ?? "bg-[#5a6572]";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-none border px-1.5 py-0.5 text-[11px] font-semibold leading-none ${cls}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  if (priority !== "URGENT") return null;
  return (
    <span className="font-mono-num inline-flex items-center rounded-none bg-[#d94f16] px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-[#ffffff]">
      Urgent
    </span>
  );
}

export type LiveConnectionState = "live" | "reconnecting" | "polling";

export function LiveIndicator({
  state,
  lastUpdatedLabel,
  dark = false,
}: {
  state: LiveConnectionState;
  lastUpdatedLabel?: string;
  dark?: boolean;
}) {
  const label =
    state === "live"
      ? "LIVE SSE"
      : state === "reconnecting"
        ? "RECONNECTING"
        : "POLLING";

  const containerCls = dark
    ? "border-[#2e3a48] bg-[#1e2733] text-[#eef1f4]"
    : "border-[#c6ccd3] bg-[#eef0f3] text-[#1a222c]";

  const dotCls =
    state === "live"
      ? "bg-[#1e7a4f]"
      : state === "reconnecting"
        ? "bg-[#d94f16]"
        : "bg-[#93a1af]";

  return (
    <span
      className={`font-mono-num inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-[11px] font-medium uppercase tracking-wider ${containerCls}`}
      title="Realtime board updates via Server-Sent Events"
    >
      <span className={`h-1.5 w-1.5 shrink-0 ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
      {lastUpdatedLabel ? (
        <span className={dark ? "text-[#93a1af]" : "text-[#5a6572]"}>
          {lastUpdatedLabel}
        </span>
      ) : null}
    </span>
  );
}
