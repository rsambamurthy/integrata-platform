/** Date helpers on plain 'YYYY-MM-DD' strings. Statutory dates are calendar dates, so no time zones in the maths. */

export const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const toUtc = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromUtc = (t: number) => { const d = new Date(t); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
export const parts = (s: string) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };

export const addDays = (s: string, n: number) => fromUtc(toUtc(s) + n * 86_400_000);
export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const monthEnd = (y: number, m: number) => iso(y, m, daysInMonth(y, m));
export const isMonthEnd = (s: string) => { const { y, m, d } = parts(s); return d === daysInMonth(y, m); };

/**
 * Calendar months later. The day is kept, or the month's last day when it has fewer days (31 Jan + 1 month =
 * 28/29 Feb). With `monthEndToMonthEnd`, a date on a month's last day moves to the target month's last day
 * (30 Jun + 9 months = 31 Mar), as UK filing deadlines are counted.
 */
export function addMonths(s: string, n: number, opts: { monthEndToMonthEnd?: boolean } = {}) {
  const { y, m, d } = parts(s);
  const idx = y * 12 + (m - 1) + n;
  const ty = Math.floor(idx / 12), tm = (idx % 12) + 1;
  const last = daysInMonth(ty, tm);
  if (opts.monthEndToMonthEnd && d === daysInMonth(y, m)) return iso(ty, tm, last);
  return iso(ty, tm, Math.min(d, last));
}

export const todayIso = () => new Date().toISOString().slice(0, 10);
/** Today's date in a time zone (e.g. 'Asia/Kolkata', 'Europe/London') — for documents dated for clients. */
export const todayIn = (timeZone: string, at = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
