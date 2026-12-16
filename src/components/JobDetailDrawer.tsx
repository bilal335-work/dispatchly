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
      className="fixed inset-0 z-50 flex justify-end bg-[#e6ebef]/60"
      role="dialog"
      aria-modal="true"
      aria-label={`Job ${job.jobNumber} details`}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#b9c6d1] bg-[#fbfcfd] shadow-xl">
        <div className="flex items-start justify-between border-b border-[#d7dfe6] px-5 py-4 text-[#182a3d]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums text-xs font-semibold text-[#55687a]">
                {job.jobNumber}
              </span>
              <JobStatusBadge status={job.status} />
              <PriorityBadge priority={job.priority} />
            </div>
            <h2 className="mt-1.5 text-[20px] font-semibold leading-snug text-[#182a3d]">{job.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#d7dfe6] p-1 text-[#55687a] hover:border-[#b9c6d1] hover:text-[#182a3d]"
            aria-label="Close job panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-[#d7dfe6] overflow-y-auto">
          {error ? (
            <div
              className="bg-[#e6ebef] px-5 py-3 text-[13px] font-medium text-[#9a3412]"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <section className="bg-[#e6ebef] p-5">
            <p className="text-[12px] font-medium text-[#55687a]">
              Customer and site
            </p>
            <p className="mt-1 text-sm font-semibold text-[#182a3d]">
              {job.customer.name}
              {job.customer.contactName &&
              job.customer.contactName !== job.customer.name
                ? ` (${job.customer.contactName})`
                : ""}
            </p>
            <div className="mt-2 space-y-1 text-xs text-[#55687a]">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{job.serviceAddress}</span>
              </p>
              {job.customer.phone ? (
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <a
                    href={`tel:${job.customer.phone}`}
                    className="tabular-nums font-medium text-[#182a3d] hover:underline"
                  >
                    {job.customer.phone}
                  </a>
                </p>
              ) : null}
            </div>
            {job.customer.accessNotes ? (
              <p className="mt-2.5 bg-[#fbfcfd] px-2.5 py-1.5 text-xs text-[#182a3d]">
                <span className="font-semibold">Access:</span>{" "}
                {job.customer.accessNotes}
              </p>
            ) : null}
            {job.summary ? (
              <p className="mt-2 text-xs text-[#55687a]">{job.summary}</p>
            ) : null}
          </section>

          <section className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[12px] font-medium text-[#55687a]">
                Status transitions
              </h3>
              <span className="tabular-nums text-[11px] text-[#55687a]">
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
              <p className="text-xs text-[#55687a]">
                Completed jobs are closed and cannot transition to another status.
              </p>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="drawer-transition-note"
                    className="block text-[12px] font-medium text-[#55687a]"
                  >
                    Status note (optional)
                  </label>
                  <input
                    id="drawer-transition-note"
                    type="text"
                    value={transitionNote}
                    onChange={(e) => setTransitionNote(e.target.value)}
                    placeholder="Optional note to attach with status change"
                    className="mt-1 w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-3 py-1.5 text-xs text-[#182a3d] outline-none focus:border-[#182a3d]"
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
                          ? "bg-[#182a3d] text-white hover:bg-[#22394f]"
                          : nextStatus === "ON_SITE"
                            ? "bg-[#182a3d] text-white hover:bg-[#22394f]"
                            : isFollowUp
                              ? "bg-[#fbfcfd] text-[#9a3412] hover:bg-[#e6ebef]"
                              : "bg-[#fbfcfd] text-[#182a3d] hover:bg-[#e6ebef]";
                      return (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTransition(nextStatus)}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${statusBtnCls}`}
                        >
                          Move to {label}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {canComplete ? (
                  <div className="flex flex-wrap items-center gap-3 border-t border-[#d7dfe6] pt-3">
                    <HoldToConfirmButton
                      key={`${job.id}-${job.status}`}
                      disabled={isBusy}
                      onConfirm={() => handleTransition("COMPLETED")}
                    />
                    <p className="text-[11px] text-[#55687a]">
                      Completing closes the job. It cannot be reopened.
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </section>

          <section className="p-5">
            <h3 className="text-[12px] font-medium text-[#55687a]">
              Customer status link
            </h3>
            <p className="mt-1 max-w-[65ch] text-xs text-[#55687a]">
              Scoped token link. Shows status, arrival window, and assigned van without
              exposing internal notes.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <code className="tabular-nums flex-1 truncate rounded-md bg-[#e6ebef] px-3 py-2 text-xs text-[#182a3d]">
                {statusLinkPath}
              </code>
              <button
                type="button"
                onClick={handleCopyStatusLink}
                className="inline-flex items-center gap-1 rounded-md bg-[#fbfcfd] px-2.5 py-1.5 text-xs font-semibold text-[#182a3d] hover:bg-[#e6ebef]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2f7a52]" />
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
                className="inline-flex items-center gap-1 rounded-md border border-[#e6ebef] bg-[#e6ebef] px-2.5 py-1.5 text-xs font-semibold text-[#182a3d] hover:bg-[#e6ebef]"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          <form onSubmit={handleSaveAssignment} className="space-y-3 p-5">
            <h3 className="text-[12px] font-medium text-[#55687a]">
              Assignment &amp; schedule
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-medium text-[#55687a]">
                  Technician
                </label>
                <select
                  value={technicianId}
                  onChange={(e) => setTechnicianId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-2.5 py-1.5 text-sm text-[#182a3d] outline-none focus:border-[#182a3d]"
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
                <label className="block text-[12px] font-medium text-[#55687a]">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as "NORMAL" | "URGENT")
                  }
                  className="mt-1 w-full rounded-md border border-[#d7dfe6] bg-[#fbfcfd] px-2.5 py-1.5 text-sm text-[#182a3d] outline-none focus:border-[#182a3d]"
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
                    className="block text-[12px] font-medium text-[#55687a]"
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
                    className="tabular-nums mt-1 w-full rounded-md border border-[#d7dfe6] px-2.5 py-1.5 text-sm text-[#182a3d] outline-none focus:border-[#182a3d]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="drawer-start-time"
                    className="block text-[12px] font-medium text-[#55687a]"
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
                    className={`tabular-nums mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm text-[#182a3d] outline-none focus:border-[#182a3d] ${
                      timeError ? "border-[#c2410c]" : "border-[#d7dfe6]"
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="drawer-end-time"
                    className="block text-[12px] font-medium text-[#55687a]"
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
                    className={`tabular-nums mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm text-[#182a3d] outline-none focus:border-[#182a3d] ${
                      timeError ? "border-[#c2410c]" : "border-[#d7dfe6]"
                    }`}
                  />
                </div>
              </div>
              {timeError ? (
                <p
                  id="drawer-time-error"
                  role="alert"
                  className="text-xs font-medium text-[#9a3412]"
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
                <p id="drawer-save-hint" className="text-xs text-[#55687a]">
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
                fillClassName="bg-[#9a3412]"
                className={`rounded-md bg-[#182a3d] px-3.5 py-1.5 text-xs font-semibold text-[#ffffff] transition hover:bg-[#9a3412] ${
                  busyAction === "save" ? "" : "disabled:opacity-50"
                }`}
              >
                Save assignment
              </ProgressButton>
            </div>
          </form>

          <section className="space-y-3 p-5">
            <h3 className="text-[12px] font-medium text-[#55687a]">
              Internal job notes ({job.notes.length})
            </h3>

            {job.notes.length === 0 ? (
              <p className="text-xs text-[#55687a]">No notes recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#d7dfe6] border-y border-[#d7dfe6]">
                {job.notes.map((note) => (
                  <li key={note.id} className="px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#182a3d]">
                        {note.authorName}{" "}
                        <span className="ml-1 text-[12px] font-normal text-[#55687a]">
                          {note.authorRole === "TECHNICIAN"
                            ? "technician"
                            : "dispatcher"}
                        </span>
                      </span>
                      <span className="tabular-nums text-[11px] text-[#55687a]">
                        {formatTime(note.createdAt, timezone)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#182a3d]">{note.body}</p>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddNote} className="space-y-1.5">
              <label
                htmlFor="drawer-add-note"
                className="block text-[12px] font-medium text-[#55687a]"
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
                  className="flex-1 rounded-md border border-[#d7dfe6] px-3 py-1.5 text-xs text-[#182a3d] outline-none focus:border-[#182a3d]"
                />
                <button
                  type="submit"
                  disabled={isBusy || !noteBody.trim()}
                  title={!noteBody.trim() ? "Write a note first" : undefined}
                  className="rounded-md bg-[#e6ebef] px-3 py-1.5 text-xs font-semibold text-[#182a3d] hover:bg-[#e6ebef] disabled:opacity-50"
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
