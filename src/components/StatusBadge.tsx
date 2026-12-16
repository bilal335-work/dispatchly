import { STATUS_LABELS, isJobStatus } from "@/lib/dispatch/state-machine";

export const STATUS_BAR_BG: Record<string, string> = {
  SCHEDULED: "bg-[#0d2138]",
  EN_ROUTE: "bg-[#175f9e]",
  ON_SITE: "bg-[#14704a]",
  COMPLETED: "bg-[#64798d]",
  NEEDS_FOLLOW_UP: "bg-[#9a6206]",
};

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED:
    "border-[#b4c5d4] bg-[#e2eaf1] text-[#0d2138]",
  EN_ROUTE:
    "border-[#b4c5d4] bg-[#f7fafc] text-[#175f9e]",
  ON_SITE:
    "border-[#b4c5d4] bg-[#f7fafc] text-[#14704a]",
  COMPLETED:
    "border-[#b4c5d4] bg-[#e9eff4] text-[#4d6379]",
  NEEDS_FOLLOW_UP:
    "border-[#9a6206]/45 bg-[#f7ead2] text-[#9a6206]",
};

const DOT_STYLES: Record<string, string> = {
  SCHEDULED: "bg-[#0d2138]",
  EN_ROUTE: "bg-[#175f9e]",
  ON_SITE: "bg-[#14704a]",
  COMPLETED: "bg-[#64798d]",
  NEEDS_FOLLOW_UP: "bg-[#9a6206]",
};

export function JobStatusBadge({ status }: { status: string }) {
  const label = isJobStatus(status) ? STATUS_LABELS[status] : status;
  const cls =
    STATUS_STYLES[status] ??
    "border-[#b4c5d4] bg-[#e2eaf1] text-[#0d2138]";
  const dotCls = DOT_STYLES[status] ?? "bg-[#0d2138]";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-none border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide leading-none ${cls}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  if (priority !== "URGENT") return null;
  return (
    <span className="inline-flex items-center rounded-none bg-[#d9480f] px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wider text-[#f7fafc]">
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
    ? "border-[#1c3858] bg-[#0d2748] text-[#edf3f8]"
    : "border-[#b4c5d4] bg-[#f7fafc] text-[#0d2138]";

  const dotCls =
    state === "live"
      ? "bg-[#14704a] ring-1 ring-[#edf3f8]/30"
      : state === "reconnecting"
        ? "bg-[#d9480f]"
        : "bg-[#64798d]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-[11px] font-bold uppercase tracking-wider ${containerCls}`}
      title="Realtime board updates via Server-Sent Events"
    >
      <span className={`h-2 w-2 shrink-0 ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
      {lastUpdatedLabel ? (
        <span className={`font-mono-num ${dark ? "text-[#9db4ca]" : "text-[#4d6379]"}`}>
          {lastUpdatedLabel}
        </span>
      ) : null}
    </span>
  );
}
