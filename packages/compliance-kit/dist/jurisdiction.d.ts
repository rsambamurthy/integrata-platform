/** What a country pack tells the shared pieces: its registry, filing reference, money and dates. */
export interface Jurisdiction {
    /** ISO 3166 alpha-2: 'IN', 'GB'. */
    code: string;
    name: string;
    /** ISO 4217: 'INR', 'GBP'. */
    currency: string;
    /** BCP 47 for formatting: 'en-IN', 'en-GB'. */
    locale: string;
    /** For "today" on client documents: 'Asia/Kolkata', 'Europe/London'. */
    timeZone: string;
    /** The registry filings go to, as shown on screens: 'MCA', 'Companies House'. */
    registry: string;
    /** The reference the registry gives a filing. */
    filingRef: {
        label: string;
        pattern: RegExp;
        hint: string;
    };
    /** The compliance year a date falls in, and its label (India: FY 2025-26). */
    yearOf: (date: string) => number;
    yearLabel: (year: number) => string;
}
export declare const defineJurisdiction: (j: Jurisdiction) => Jurisdiction;
