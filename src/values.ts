/** Shapes every public API uses the same way (§4.2): money, paging and ?since=. */
import { z } from 'zod';

/** Money as { amount: "12500.00", currency: "INR" } — the amount as a string so no system rounds it. */
export const money = (amount: number | string | null | undefined, currency: string, decimals = 2) =>
  amount === null || amount === undefined || amount === '' ? null : { amount: Number(amount).toFixed(decimals), currency };
export const Money = z.object({ amount: z.string().regex(/^-?\d+(\.\d+)?$/), currency: z.string().length(3) });

/** ?page=&pageSize= (default 50, max 200) and ?since= (ISO 8601). */
export const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
  since: z.string().datetime({ offset: true }).optional(),
});
export const pageOf = (q: { page: number; pageSize: number }) => ({ limit: q.pageSize, offset: (q.page - 1) * q.pageSize });
export const listAnswer = <T>(items: T[], total: number, q: { page: number; pageSize: number }) => ({ items, total, page: q.page, pageSize: q.pageSize });
