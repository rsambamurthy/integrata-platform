/**
 * Numbers, money and dates in the workspace's own format (Integrata Standard §2.5). The product sets the locale and
 * currency once the workspace is known (setLocale); every screen then formats through these helpers.
 */
import { customDate } from './text.js';

export interface LocaleInfo { locale: string; currency: string; country?: string; [extra: string]: unknown }
let current: LocaleInfo = { country: 'IN', currency: 'INR', locale: 'en-IN' };

/** Set the workspace's locale and currency (e.g. from its country pack). Missing fields keep their value. */
export function setLocale(l?: Partial<LocaleInfo> | null) {
  if (l?.locale) current = { ...current, ...l } as LocaleInfo;
}
export const localeInfo = () => current;
export const loc = () => current.locale;

/** Whole numbers and counts in the workspace's format (India: 1,00,000). */
export const num = (n: number, opts?: Intl.NumberFormatOptions) => n.toLocaleString(current.locale, opts);

/** Money with the currency's own number of decimals (INR 2, BHD 3, JPY 0). `display: 'code'` shows "USD 1,250.00". */
export const money = (v: string | number | null | undefined, cur = current.currency, opts: { display?: 'symbol' | 'code' } = {}) =>
  v === null || v === undefined || v === '' ? '—'
    : new Intl.NumberFormat(current.locale, { style: 'currency', currency: cur, ...(opts.display === 'code' ? { currencyDisplay: 'code' } : {}) }).format(Number(v));

/** Money in short form for tiles (India: ₹1.64 Cr, ₹14.4 L; elsewhere $1.2M). */
export const moneyShort = (v: string | number | null | undefined, cur = current.currency) =>
  v === null || v === undefined || v === '' ? '—' : new Intl.NumberFormat(current.locale, { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 2 }).format(Number(v));

/** 30 Nov 2026 */
export const fmtDate = (s?: string | number | Date | null) => {
  if (!s && s !== 0) return '—';
  return customDate(s, false) ?? new Date(s).toLocaleDateString(loc(), { day: '2-digit', month: 'short', year: 'numeric' });
};
/** 30 Nov, 14:05 */
export const fmtDateTime = (s?: string | number | Date | null) => {
  if (!s && s !== 0) return '—';
  return customDate(s, true) ?? new Date(s).toLocaleString(loc(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};
/** 845 KB, 2.4 MB */
export const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Two-letter monogram: "VendorGate" → "VG", "Acme Supplier Portal" → "AS". */
export function monogram(name = 'Integrata') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  const caps = name.match(/[A-Z]/g);
  return (caps && caps.length > 1 ? caps[0] + caps[1] : name.slice(0, 2)).toUpperCase();
}

/** "IN_PROGRESS" → "In progress". */
export const humanize = (s: string) => s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
