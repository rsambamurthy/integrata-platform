export interface LocaleInfo {
    locale: string;
    currency: string;
    country?: string;
    [extra: string]: unknown;
}
/** Set the workspace's locale and currency (e.g. from its country pack). Missing fields keep their value. */
export declare function setLocale(l?: Partial<LocaleInfo> | null): void;
export declare const localeInfo: () => LocaleInfo;
export declare const loc: () => string;
/** Whole numbers and counts in the workspace's format (India: 1,00,000). */
export declare const num: (n: number, opts?: Intl.NumberFormatOptions) => string;
/** Money with the currency's own number of decimals (INR 2, BHD 3, JPY 0). `display: 'code'` shows "USD 1,250.00". */
export declare const money: (v: string | number | null | undefined, cur?: string, opts?: {
    display?: "symbol" | "code";
}) => string;
/** Money in short form for tiles (India: ₹1.64 Cr, ₹14.4 L; elsewhere $1.2M). */
export declare const moneyShort: (v: string | number | null | undefined, cur?: string) => string;
/** 30 Nov 2026 */
export declare const fmtDate: (s?: string | number | Date | null) => string;
/** 30 Nov, 14:05 */
export declare const fmtDateTime: (s?: string | number | Date | null) => string;
/** 845 KB, 2.4 MB */
export declare const fmtSize: (n: number) => string;
/** Two-letter monogram: "VendorGate" → "VG", "Acme Supplier Portal" → "AS". */
export declare function monogram(name?: string): string;
/** "IN_PROGRESS" → "In progress". */
export declare const humanize: (s: string) => string;
