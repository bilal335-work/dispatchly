import { DateTime } from "luxon";

export function getTodayDateStr(timezone: string, now = new Date()): string {
  return DateTime.fromJSDate(now, { zone: timezone }).toISODate() ?? "";
}

export function getDayBoundsUtc(
  dateStr: string,
  timezone: string
): { start: Date; end: Date } {
  const dayStart = DateTime.fromISO(dateStr, { zone: timezone }).startOf("day");
  if (!dayStart.isValid) {
    throw new Error(`Invalid date or timezone: ${dateStr} (${timezone})`);
  }
  const dayEnd = dayStart.plus({ days: 1 });
  return {
    start: dayStart.toUTC().toJSDate(),
    end: dayEnd.toUTC().toJSDate(),
  };
}

export function localDateTimeToUtc(
  dateStr: string,
  timeStr: string,
  timezone: string
): Date {
  const dt = DateTime.fromISO(`${dateStr}T${timeStr}`, { zone: timezone });
  if (!dt.isValid) {
    throw new Error(`Invalid local date/time: ${dateStr} ${timeStr}`);
  }
  return dt.toUTC().toJSDate();
}

export function formatTime(
  value: Date | string,
  timezone: string
): string {
  const dt =
    typeof value === "string"
      ? DateTime.fromISO(value, { zone: "utc" }).setZone(timezone)
      : DateTime.fromJSDate(value, { zone: timezone });
  return dt.toFormat("h:mm a");
}

export function formatTimeRange(
  start: Date | string,
  end: Date | string,
  timezone: string
): string {
  return `${formatTime(start, timezone)} - ${formatTime(end, timezone)}`;
}

export function formatDateHeading(dateStr: string, timezone: string): string {
  const dt = DateTime.fromISO(dateStr, { zone: timezone });
  if (!dt.isValid) return dateStr;
  return dt.toFormat("cccc, LLL d, yyyy");
}

export function formatTimeInputValue(
  value: Date | string,
  timezone: string
): string {
  const dt =
    typeof value === "string"
      ? DateTime.fromISO(value, { zone: "utc" }).setZone(timezone)
      : DateTime.fromJSDate(value, { zone: timezone });
  return dt.toFormat("HH:mm");
}

export function formatDateInputValue(
  value: Date | string,
  timezone: string
): string {
  const dt =
    typeof value === "string"
      ? DateTime.fromISO(value, { zone: "utc" }).setZone(timezone)
      : DateTime.fromJSDate(value, { zone: timezone });
  return dt.toISODate() ?? "";
}

export function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return "No data";
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const hrs = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}
