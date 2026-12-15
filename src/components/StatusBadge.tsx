import { STATUS_LABELS, isJobStatus } from "@/lib/dispatch/state-machine";

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: "border-slate-300 bg-slate-100 text-slate-800",
  EN_ROUTE: "border-amber-300 bg-amber-50 text-amber-900",
  ON_SITE: "border-emerald-300 bg-emerald-50 text-emerald-900",
  COMPLETED: "border-stone-300 bg-stone-100 text-stone-700",
  NEEDS_FOLLOW_UP: "border-red-300 bg-red-50 text-red-900",
};

const DOT_STYLES: Record<string, string> = {
  SCHEDULED: "bg-slate-500",
  EN_ROUTE: "bg-amber-600",
  ON_SITE: "bg-emerald-600",
  COMPLETED: "bg-stone-500",
  NEEDS_FOLLOW_UP: "bg-red-600",
};

export function JobStatusBadge({ status }: { status: string }) {
  const label = isJobStatus(status) ? STATUS_LABELS[status] : status;
  const cls =
    STATUS_STYLES[status] ?? "border-[#d4d9d2] bg-[#eaede9] text-[#525b56]";
  const dotCls = DOT_STYLES[status] ?? "bg-[#525b56]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotCls}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  if (priority !== "URGENT") return null;
  return (
    <span className="inline-flex items-center rounded border border-[#c24914]/40 bg-[#c24914]/10 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#9f390d]">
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
}) {
  const label =
    state === "live"
      ? "Live SSE"
      : state === "reconnecting"
        ? "Reconnecting"
        : "Live polling";

  const pillCls =
    state === "live"
      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
      : state === "reconnecting"
        ? "border-amber-300 bg-amber-50 text-amber-900"
        : "border-slate-300 bg-slate-100 text-slate-800";

  const dotCls =
    state === "live"
      ? "bg-emerald-600 animate-pulse"
      : state === "reconnecting"
        ? "bg-amber-500"
        : "bg-slate-500";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium ${pillCls}`}
      title="Realtime board updates via Server-Sent Events"
    >
      <span className={`h-2 w-2 rounded-full ${dotCls}`} aria-hidden="true" />
      <span>{label}</span>
      {lastUpdatedLabel ? (
        <span className="font-mono-num text-[11px] opacity-75">
          {lastUpdatedLabel}
        </span>
      ) : null}
    </span>
  );
}
