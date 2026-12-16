"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, MapPin, Phone, X } from "lucide-react";
import {
  STATUS_LABELS,
  getAllowedNextStatuses,
  isJobStatus,
} from "@/lib/dispatch/state-machine";
import {
  formatDateInputValue,
  formatTime,
  formatTimeInputValue,
  localDateTimeToUtc,
} from "@/lib/format";
import type {
  ConflictItem,
  DispatchJob,
  DispatchTechnician,
} from "@/lib/types";
import { JobStatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { ConflictAlert } from "@/components/ConflictAlert";
import { HoldToConfirmButton } from "@/components/HoldToConfirmButton";
import { ProgressButton } from "@/components/ProgressButton";

export function JobDetailDrawer({
  job,
  technicians,
  timezone,
  onClose,
  onUpdated,
}: {
  job: DispatchJob | null;
  technicians: DispatchTechnician[];
  timezone: string;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}) {
  const [technicianId, setTechnicianId] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [priority, setPriority] = useState<"NORMAL" | "URGENT">("NORMAL");
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [acknowledgeConflicts, setAcknowledgeConflicts] = useState(false);

  const [transitionNote, setTransitionNote] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [busyAction, setBusyAction] = useState<
    "transition" | "save" | "note" | null
  >(null);
  const [timeError, setTimeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isBusy = busyAction !== null;

  useEffect(() => {
    if (!job) return;
    setTechnicianId(job.technicianId ?? "");
    setDateStr(formatDateInputValue(job.scheduledStartAt, timezone));
    setStartTime(formatTimeInputValue(job.scheduledStartAt, timezone));
    setEndTime(formatTimeInputValue(job.scheduledEndAt, timezone));
    setPriority(job.priority === "URGENT" ? "URGENT" : "NORMAL");
    setConflicts([]);
    setAcknowledgeConflicts(false);
    setTransitionNote("");
    setNoteBody("");
    setTimeError(null);
    setError(null);
  }, [job, timezone]);

  useEffect(() => {
    if (!job || !technicianId || !dateStr || !startTime || !endTime) {
      setConflicts([]);
      setAcknowledgeConflicts(false);
      return;
    }

    if (job.status === "COMPLETED") {
      setConflicts([]);
      return;
    }

    let cancelled = false;
    async function check() {
      if (!job) return;
      try {
        const startUtc = localDateTimeToUtc(dateStr, startTime, timezone);
        const endUtc = localDateTimeToUtc(dateStr, endTime, timezone);
        if (endUtc <= startUtc) {
          if (!cancelled) setConflicts([]);
          return;
        }
        const res = await fetch("/api/jobs/check-conflicts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            technicianId,
            scheduledStartAt: startUtc.toISOString(),
            scheduledEndAt: endUtc.toISOString(),
            excludeJobId: job.id,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { conflicts: ConflictItem[] };
        if (!cancelled) {
          setConflicts(data.conflicts);
          setAcknowledgeConflicts(false);
        }
      } catch {
        // Ignore transient preview check errors
      }
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, [job, technicianId, dateStr, startTime, endTime, timezone]);

  if (!job) return null;

  const allowedNext = getAllowedNextStatuses(job.status);
  const routineNext = allowedNext.filter((s) => s !== "COMPLETED");
  const canComplete = allowedNext.includes("COMPLETED");
  const activeTechs = technicians.filter((t) => t.isActive);
  const statusLinkPath = `/status/${job.statusToken}`;
  const unacknowledgedConflicts =
    conflicts.length > 0 && !acknowledgeConflicts;

  async function handleCopyStatusLink() {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${statusLinkPath}`
        : statusLinkPath;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleTransition(toStatus: string) {
    if (!job) return;
    setBusyAction("transition");
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus,
          note: transitionNote.trim() || undefined,
          authorRole: "DISPATCHER",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Status update rejected.");
      }
      setTransitionNote("");
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    setError(null);
    setTimeError(null);

    const startUtc = localDateTimeToUtc(dateStr, startTime, timezone);
    const endUtc = localDateTimeToUtc(dateStr, endTime, timezone);
    if (endUtc <= startUtc) {
      setTimeError("Scheduled end time must be after start time.");
      return;
    }

    setBusyAction("save");
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          technicianId: technicianId || null,
          priority,
          scheduledStartAt: startUtc.toISOString(),
          scheduledEndAt: endUtc.toISOString(),
          acknowledgeConflicts,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        conflicts?: ConflictItem[];
      };

      if (res.status === 409 && data.conflicts) {
        setConflicts(data.conflicts);
        setError(data.error || "Technician has an overlapping job.");
        setBusyAction(null);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to save assignment.");
      }

      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!job || !noteBody.trim()) return;
    setBusyAction("note");
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: noteBody.trim(),
          authorRole: "DISPATCHER",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not add note.");
      }
      setNoteBody("");
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add note.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#161d25]/60"
      role="dialog"
      aria-modal="true"
      aria-label={`Job ${job.jobNumber} details`}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#aeb6c0] bg-[#ffffff] shadow-xl">
        <div className="flex items-start justify-between border-b border-[#2a3441] bg-[#161d25] px-5 py-4 text-[#eef1f4]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#93a1af]">
                {job.jobNumber}
              </span>
              <JobStatusBadge status={job.status} />
              <PriorityBadge priority={job.priority} />
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-[#eef1f4]">{job.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[2px] border border-[#323e4d] p-1 text-[#93a1af] hover:border-[#aeb6c0] hover:text-[#eef1f4]"
            aria-label="Close job panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-[#c6ccd3] overflow-y-auto">
          {error ? (
            <div
              className="border-l-4 border-l-[#d94f16] bg-[#eef0f3] px-5 py-3 text-xs font-semibold text-[#b53f0f]"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <section className="bg-[#eef0f3] p-5">
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]">
              Customer &amp; Site
            </p>
            <p className="mt-1 text-sm font-bold text-[#1a222c]">
              {job.customer.name}
              {job.customer.contactName &&
              job.customer.contactName !== job.customer.name
                ? ` (${job.customer.contactName})`
                : ""}
            </p>
            <div className="mt-2 space-y-1 text-xs text-[#5a6572]">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{job.serviceAddress}</span>
              </p>
              {job.customer.phone ? (
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <a
                    href={`tel:${job.customer.phone}`}
                    className="font-mono-num font-medium text-[#1a222c] hover:underline"
                  >
                    {job.customer.phone}
                  </a>
                </p>
              ) : null}
            </div>
            {job.customer.accessNotes ? (
              <p className="mt-2.5 border border-[#c6ccd3] border-l-2 border-l-[#d94f16] bg-[#ffffff] px-2.5 py-1.5 text-xs text-[#1a222c]">
                <span className="font-semibold">Access:</span>{" "}
                {job.customer.accessNotes}
              </p>
            ) : null}
            {job.summary ? (
              <p className="mt-2 text-xs text-[#5a6572]">{job.summary}</p>
            ) : null}
          </section>

          <section className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
                Status transitions
              </h3>
              <span className="font-mono-num text-[11px] text-[#5a6572]">
                {job.enRouteAt
                  ? `En route ${formatTime(job.enRouteAt, timezone)}`
                  : "Not dispatched"}
                {job.arrivedAt
                  ? ` · Arrived ${formatTime(job.arrivedAt, timezone)}`
                  : ""}
                {job.completedAt
                  ? ` · Done ${formatTime(job.completedAt, timezone)}`
                  : ""}
              </span>
            </div>

            {allowedNext.length === 0 ? (
              <p className="text-xs text-[#5a6572]">
                Completed jobs are closed and cannot transition to another status.
              </p>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="drawer-transition-note"
                    className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
                  >
                    Status note (optional)
                  </label>
                  <input
                    id="drawer-transition-note"
                    type="text"
                    value={transitionNote}
                    onChange={(e) => setTransitionNote(e.target.value)}
                    placeholder="Optional note to attach with status change"
                    className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-3 py-1.5 text-xs text-[#1a222c] outline-none focus:border-[#1a222c]"
                  />
                </div>
                {routineNext.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {routineNext.map((nextStatus) => {
                      const label = isJobStatus(nextStatus)
                        ? STATUS_LABELS[nextStatus]
                        : nextStatus;
                      const isFollowUp = nextStatus === "NEEDS_FOLLOW_UP";
                      const statusBtnCls =
                        nextStatus === "EN_ROUTE"
                          ? "border border-[#2563a8] bg-[#2563a8] text-[#ffffff] hover:bg-[#1d4f88]"
                          : nextStatus === "ON_SITE"
                            ? "border border-[#1e7a4f] bg-[#1e7a4f] text-[#ffffff] hover:bg-[#17603e]"
                            : isFollowUp
                              ? "border border-[#d94f16] bg-[#ffffff] text-[#b53f0f] hover:bg-[#eef0f3]"
                              : "border border-[#c6ccd3] bg-[#ffffff] text-[#1a222c] hover:bg-[#eef0f3]";
                      return (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTransition(nextStatus)}
                          className={`rounded-[2px] px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${statusBtnCls}`}
                        >
                          Move to {label}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {canComplete ? (
                  <div className="flex flex-wrap items-center gap-3 border-t border-[#c6ccd3] pt-3">
                    <HoldToConfirmButton
                      key={`${job.id}-${job.status}`}
                      disabled={isBusy}
                      onConfirm={() => handleTransition("COMPLETED")}
                    />
                    <p className="text-[11px] text-[#5a6572]">
                      Completing closes the job. It cannot be reopened.
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </section>

          <section className="p-5">
            <h3 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
              Customer status link
            </h3>
            <p className="mt-1 max-w-[65ch] text-xs text-[#5a6572]">
              Scoped token link. Shows status, arrival window, and assigned van without
              exposing internal notes.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <code className="font-mono-num flex-1 truncate rounded-[2px] border border-[#c6ccd3] bg-[#eef0f3] px-2.5 py-1.5 text-xs text-[#1a222c]">
                {statusLinkPath}
              </code>
              <button
                type="button"
                onClick={handleCopyStatusLink}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-2.5 py-1.5 text-xs font-semibold text-[#1a222c] hover:bg-[#eef0f3]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1e7a4f]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
              <Link
                href={statusLinkPath}
                target="_blank"
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#161d25] bg-[#161d25] px-2.5 py-1.5 text-xs font-semibold text-[#eef1f4] hover:bg-[#232d39]"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          <form onSubmit={handleSaveAssignment} className="space-y-3 p-5">
            <h3 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
              Assignment &amp; schedule
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-mono-num block text-[11px] font-semibold uppercase text-[#5a6572]">
                  Technician
                </label>
                <select
                  value={technicianId}
                  onChange={(e) => setTechnicianId(e.target.value)}
                  className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-2.5 py-1.5 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
                >
                  <option value="">Unassigned</option>
                  {activeTechs.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.vanNumber || t.specialty})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-mono-num block text-[11px] font-semibold uppercase text-[#5a6572]">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "NORMAL" | "URGENT")
                  }
                  className="mt-1 w-full rounded-[2px] border border-[#c6ccd3] bg-[#ffffff] px-2.5 py-1.5 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="drawer-date"
                    className="font-mono-num block text-[11px] font-semibold uppercase text-[#5a6572]"
                  >
                    Date
                  </label>
                  <input
                    id="drawer-date"
                    type="date"
                    value={dateStr}
                    onChange={(e) => {
                      setDateStr(e.target.value);
                      setTimeError(null);
                    }}
                    className="font-mono-num mt-1 w-full rounded-[2px] border border-[#c6ccd3] px-2.5 py-1.5 text-sm text-[#1a222c] outline-none focus:border-[#1a222c]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="drawer-start-time"
                    className="font-mono-num block text-[11px] font-semibold uppercase text-[#5a6572]"
                  >
                    Start
                  </label>
                  <input
                    id="drawer-start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setTimeError(null);
                    }}
                    aria-invalid={timeError ? true : undefined}
                    aria-describedby={timeError ? "drawer-time-error" : undefined}
                    className={`font-mono-num mt-1 w-full rounded-[2px] border px-2.5 py-1.5 text-sm text-[#1a222c] outline-none focus:border-[#1a222c] ${
                      timeError ? "border-[#d94f16]" : "border-[#c6ccd3]"
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="drawer-end-time"
                    className="font-mono-num block text-[11px] font-semibold uppercase text-[#5a6572]"
                  >
                    End
                  </label>
                  <input
                    id="drawer-end-time"
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setTimeError(null);
                    }}
                    aria-invalid={timeError ? true : undefined}
                    aria-describedby={timeError ? "drawer-time-error" : undefined}
                    className={`font-mono-num mt-1 w-full rounded-[2px] border px-2.5 py-1.5 text-sm text-[#1a222c] outline-none focus:border-[#1a222c] ${
                      timeError ? "border-[#d94f16]" : "border-[#c6ccd3]"
                    }`}
                  />
                </div>
              </div>
              {timeError ? (
                <p
                  id="drawer-time-error"
                  role="alert"
                  className="text-xs font-medium text-[#b53f0f]"
                >
                  {timeError}
                </p>
              ) : null}
            </div>

            <ConflictAlert
              conflicts={conflicts}
              timezone={timezone}
              acknowledged={acknowledgeConflicts}
              onAcknowledgeChange={setAcknowledgeConflicts}
            />

            <div className="flex flex-wrap items-center justify-end gap-3">
              {unacknowledgedConflicts ? (
                <p id="drawer-save-hint" className="text-xs text-[#5a6572]">
                  Tick the overlap acknowledgement above to save.
                </p>
              ) : null}
              <ProgressButton
                type="submit"
                busy={busyAction === "save"}
                disabled={isBusy || unacknowledgedConflicts}
                aria-describedby={
                  unacknowledgedConflicts ? "drawer-save-hint" : undefined
                }
                fillClassName="bg-[#b53f0f]"
                className={`rounded-[2px] bg-[#d94f16] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] transition hover:bg-[#b53f0f] ${
                  busyAction === "save" ? "" : "disabled:opacity-50"
                }`}
              >
                Save assignment
              </ProgressButton>
            </div>
          </form>

          <section className="space-y-3 p-5">
            <h3 className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[#5a6572]">
              Internal job notes ({job.notes.length})
            </h3>

            {job.notes.length === 0 ? (
              <p className="text-xs text-[#5a6572]">No notes recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#c6ccd3] border border-[#c6ccd3] bg-[#eef0f3]">
                {job.notes.map((note) => (
                  <li key={note.id} className="px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1a222c]">
                        {note.authorName}{" "}
                        <span className="font-mono-num ml-1 border border-[#c6ccd3] bg-[#ffffff] px-1 py-0.5 text-[10px] font-medium uppercase text-[#5a6572]">
                          {note.authorRole}
                        </span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#5a6572]">
                        {formatTime(note.createdAt, timezone)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#1a222c]">{note.body}</p>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddNote} className="space-y-1.5">
              <label
                htmlFor="drawer-add-note"
                className="font-mono-num block text-[11px] font-semibold uppercase tracking-wider text-[#5a6572]"
              >
                Add a note
              </label>
              <div className="flex gap-2">
                <input
                  id="drawer-add-note"
                  type="text"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Add dispatch note for field tech..."
                  className="flex-1 rounded-[2px] border border-[#c6ccd3] px-3 py-1.5 text-xs text-[#1a222c] outline-none focus:border-[#1a222c]"
                />
                <button
                  type="submit"
                  disabled={isBusy || !noteBody.trim()}
                  title={!noteBody.trim() ? "Write a note first" : undefined}
                  className="rounded-[2px] bg-[#161d25] px-3 py-1.5 text-xs font-semibold text-[#eef1f4] hover:bg-[#232d39] disabled:opacity-50"
                >
                  Add note
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
