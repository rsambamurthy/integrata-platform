/** Shapes every public API uses the same way (§4.2): money, paging and ?since=. */
import { z } from 'zod';
/** Money as { amount: "12500.00", currency: "INR" } — the amount as a string so no system rounds it. */
export declare const money: (amount: number | string | null | undefined, currency: string, decimals?: number) => {
    amount: string;
    currency: string;
} | null;
export declare const Money: z.ZodObject<{
    amount: z.ZodString;
    currency: z.ZodString;
}, "strip", z.ZodTypeAny, {
    amount: string;
    currency: string;
}, {
    amount: string;
    currency: string;
}>;
/** ?page=&pageSize= (default 50, max 200) and ?since= (ISO 8601). */
export declare const ListQuery: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
    since: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
    since?: string | undefined;
}, {
    page?: number | undefined;
    pageSize?: number | undefined;
    since?: string | undefined;
}>;
export declare const pageOf: (q: {
    page: number;
    pageSize: number;
}) => {
    limit: number;
    offset: number;
};
export declare const listAnswer: <T>(items: T[], total: number, q: {
    page: number;
    pageSize: number;
}) => {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
};
