import { Temporal } from '@js-temporal/polyfill';
import { findIana } from 'windows-iana';

export type GraphDateTime = { dateTime: string; timeZone: string; allDay?: boolean };
export type DueView = { date: Date; allDay: boolean };

// Graph can return either an offset, an IANA zone or a Windows time zone.
export function graphDateTimeToUtc(value: GraphDateTime): string | null {
  try {
    if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(value.dateTime)) {
      return new Date(Temporal.Instant.from(value.dateTime).epochMilliseconds).toISOString();
    }
    let zone = value.timeZone;
    try { new Intl.DateTimeFormat('en', { timeZone: zone }).format(); }
    catch { zone = findIana(zone)[0]; }
    if (!zone) return null;
    // During a repeated hour choose the earlier instant. Reject nonexistent local times.
    const local = Temporal.PlainDateTime.from(value.dateTime);
    const zoned = local.toZonedDateTime(zone, { disambiguation: 'earlier' });
    if (!zoned.toPlainDateTime().equals(local)) return null;
    return new Date(zoned.epochMilliseconds).toISOString();
  } catch { return null; }
}

// To Do due dates carry a date without a time; Graph sends them at midnight in the task's zone.
const isMidnightText = (dateTime: string) => /T00:00:00(?:\.0+)?(?:Z|[+-]\d{2}:\d{2})?$/i.test(dateTime);
const isMidnight = (date: Date, utc: boolean) => (utc ? date.getUTCHours() : date.getHours()) === 0 &&
  (utc ? date.getUTCMinutes() : date.getMinutes()) === 0 && (utc ? date.getUTCSeconds() : date.getSeconds()) === 0 &&
  (utc ? date.getUTCMilliseconds() : date.getMilliseconds()) === 0;
// Noon keeps the calendar day stable across daylight saving changes.
const calendarDay = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12);

// Timed due dates are stored as UTC instants so every device shows the same moment.
// A date without a time keeps the calendar day To Do shows, so no device can shift it.
// A value that cannot be converted is kept as it is.
export function normalizeDue(value: GraphDateTime | null | undefined): GraphDateTime | null {
  if (!value) return null;
  if (isMidnightText(value.dateTime)) return { ...value, allDay: true };
  const utc = graphDateTimeToUtc(value);
  return utc ? { dateTime: utc, timeZone: 'UTC' } : value;
}

// Reads a stored due date, including older rows that kept the source time zone.
export function dueInstant(value: GraphDateTime | null | undefined): Date | null {
  const utc = value ? graphDateTimeToUtc(value) : null;
  return utc ? new Date(utc) : null;
}

// How a due date is read: a calendar day without a time, or an instant.
// Rows imported before date-only values were flagged are recognised by a midnight instant.
export function dueView(value: GraphDateTime | null | undefined, imported = false): DueView | null {
  if (!value) return null;
  const stored = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.dateTime);
  if (value.allDay && stored) return { date: calendarDay(+stored[1], +stored[2], +stored[3]), allDay: true };
  const instant = dueInstant(value);
  if (!instant) return null;
  if (imported && isMidnight(instant, true)) {
    const utc = /^(\d{4})-(\d{2})-(\d{2})/.exec(instant.toISOString())!;
    return { date: calendarDay(+utc[1], +utc[2], +utc[3]), allDay: true };
  }
  if (isMidnight(instant, false)) {
    return { date: calendarDay(instant.getFullYear(), instant.getMonth() + 1, instant.getDate()), allDay: true };
  }
  return { date: instant, allDay: false };
}
