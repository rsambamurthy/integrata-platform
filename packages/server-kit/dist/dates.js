const formatters = new Map();
function formatter(timeZone) {
    let f = formatters.get(timeZone);
    if (!f) {
        f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
        formatters.set(timeZone, f);
    }
    return f;
}
/** The calendar day it is at `at` (default now) in `timeZone`, e.g. 'Asia/Kolkata'. */
export function calendarDay(timeZone, at = new Date()) {
    const parts = Object.fromEntries(formatter(timeZone).formatToParts(at).map((p) => [p.type, p.value]));
    const year = Number(parts.year);
    const month = Number(parts.month);
    const day = Number(parts.day);
    const date = new Date(Date.UTC(year, month - 1, day));
    const lastOfMonth = new Date(Date.UTC(year, month - 1, day + 1)).getUTCDate() === 1;
    return { year, month, day, iso: `${parts.year}-${parts.month}-${parts.day}`, date, lastOfMonth };
}
/** `date` moved by whole days in UTC (for DATE-column ranges such as [today, today + 1)). */
export function addDays(date, days) {
    return new Date(date.getTime() + days * 86_400_000);
}
