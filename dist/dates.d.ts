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
/** The calendar day it is at `at` (default now) in `timeZone`, e.g. 'Asia/Kolkata'. */
export declare function calendarDay(timeZone: string, at?: Date): CalendarDay;
/** `date` moved by whole days in UTC (for DATE-column ranges such as [today, today + 1)). */
export declare function addDays(date: Date, days: number): Date;
