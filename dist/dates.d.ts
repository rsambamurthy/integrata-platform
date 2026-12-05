/** Date helpers on plain 'YYYY-MM-DD' strings. Statutory dates are calendar dates, so no time zones in the maths. */
export declare const iso: (y: number, m: number, d: number) => string;
export declare const parts: (s: string) => {
    y: number;
    m: number;
    d: number;
};
export declare const addDays: (s: string, n: number) => string;
export declare const daysBetween: (from: string, to: string) => number;
export declare const daysInMonth: (y: number, m: number) => number;
export declare const monthEnd: (y: number, m: number) => string;
export declare const isMonthEnd: (s: string) => boolean;
/**
 * Calendar months later. The day is kept, or the month's last day when it has fewer days (31 Jan + 1 month =
 * 28/29 Feb). With `monthEndToMonthEnd`, a date on a month's last day moves to the target month's last day
 * (30 Jun + 9 months = 31 Mar), as UK filing deadlines are counted.
 */
export declare function addMonths(s: string, n: number, opts?: {
    monthEndToMonthEnd?: boolean;
}): string;
export declare const todayIso: () => string;
/** Today's date in a time zone (e.g. 'Asia/Kolkata', 'Europe/London') — for documents dated for clients. */
export declare const todayIn: (timeZone: string, at?: Date) => string;
