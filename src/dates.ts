/**
 * Calendar days in a time zone, for scheduled jobs and anything else that asks "what day is it" on a server whose
 * clock is UTC. A job scheduled at 00:05 IST runs at 18:35 UTC the day before, so `new Date().getDate()` there gives
 * the wrong day; `calendarDay('Asia/Kolkata')` gives the right one.
 *
 * `date` is UTC midnight of that calendar day: the value a SQL DATE column holds (Prisma, Drizzle and pg all read DATE
 * as UTC midnight), so it can be compared with and written to DATE columns directly.
 */
export interface CalendarDay {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
  /** YYYY-MM-DD */
  iso: string;
  /** UTC midnight of this calendar day. */
  date: Date;
  /** True on the last day of the month. */
  lastOfMonth: boolean;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    formatters.set(timeZone, f);
  }
  return f;
}

/** The calendar day it is at `at` (default now) in `timeZone`, e.g. 'Asia/Kolkata'. */
export function calendarDay(timeZone: string, at: Date = new Date()): CalendarDay {
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(at).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const date = new Date(Date.UTC(year, month - 1, day));
  const lastOfMonth = new Date(Date.UTC(year, month - 1, day + 1)).getUTCDate() === 1;
  return { year, month, day, iso: `${parts.year}-${parts.month}-${parts.day}`, date, lastOfMonth };
}

/** `date` moved by whole days in UTC (for DATE-column ranges such as [today, today + 1)). */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}
