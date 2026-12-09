/**
 * The Integrata Ledger client every product posts with (SmartAppt Gold first, the ERP next): one place that knows
 * Ledger's addresses, its keys and its error shape, so no product re-types them. Plain `fetch`, no dependencies.
 *
 * - `ledgerPlatform({ url, platformToken })`: Integratatech's side — create a company (one set of books) and issue or
 *   revoke the API keys a product posts with.
 * - `ledgerClient({ url, key })`: a product's side, with a company's `lg_…` key — the migration steps, vouchers
 *   (with Idempotency-Key), cancelling by source, and reports.
 *
 * Request and answer bodies are described by Ledger's OpenAPI (`/api/v1/openapi.json`); they are passed through
 * here, not re-typed, so Ledger stays their one definition.
 */

export interface LedgerVouchers {
  from: string | null; to: string | null; truncated: boolean;
  vouchers: {
    id: string; number: string | null; type: string; date: string; narration: string; externalRef: string | null; createdAt: string;
    lines: { id: string; accountCode: string; partyRef: string | null; partyName: string | null; debit: { amount: string }; credit: { amount: string }; narration: string | null }[];
  }[];
}

export interface ExternalResult {
  result: 'CREATED' | 'UNCHANGED' | 'POSTED' | 'UPDATED' | 'REPLACED' | 'CANCELLED' | 'ABSENT';
  voucher: { id: string; number: string | null; status: string } | null;
}

export class LedgerError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: unknown) {
    super(message);
    this.name = 'LedgerError';
  }
}

export interface LedgerConnection {
  /** Ledger's base address, e.g. https://integrata-ledger-production.up.railway.app */
  url: string;
  /** Milliseconds before a call is abandoned (default 30 s; migration batches can be slow). */
  timeoutMs?: number;
  /** For tests. */
  fetch?: typeof fetch;
}

type Json = Record<string, unknown>;
type Body = Json | unknown[] | undefined;

async function call<T>(c: LedgerConnection, auth: string, method: string, path: string, body?: Body, headers: Record<string, string> = {}): Promise<T> {
  const f = c.fetch ?? fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), c.timeoutMs ?? 30_000);
  let res: Response;
  try {
    res = await f(`${c.url.replace(/\/+$/, '')}${path}`, {
      method,
      headers: { authorization: `Bearer ${auth}`, accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new LedgerError(0, `Integrata Ledger could not be reached: ${(e as Error).name === 'AbortError' ? 'timed out' : (e as Error).message}`, 'LEDGER_UNREACHABLE');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let data: unknown = undefined;
  try { data = text ? JSON.parse(text) : undefined; } catch { data = text; }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string; code?: string; details?: unknown };
    throw new LedgerError(res.status, d.error ?? d.message ?? `Integrata Ledger answered ${res.status}`, d.code, d.details);
  }
  return data as T;
}

const q = (params: Record<string, string | number | undefined | null>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const t = s.toString();
  return t ? `?${t}` : '';
};

/** Integratatech's side: companies and the keys products post with. */
export function ledgerPlatform(c: LedgerConnection & { platformToken: string }) {
  const p = <T>(method: string, path: string, body?: Body) => call<T>(c, c.platformToken, method, `/api/platform${path}`, body);
  return {
    createCompany: (body: { name: string; template: 'ASSOCIATION' | 'MSME_TRADING'; legalName?: string | null; pan?: string | null; stateCode?: string | null; fyStartMonth?: number; integrataOrgId?: string | null }) =>
      p<{ id: string; name: string } & Json>('POST', '/companies', body),
    issueKey: (companyId: string, body: { name: string; product: string; productTenant?: string | null; permissions?: string[] }) =>
      p<{ id: string; key: string; shown: string; product: string; productTenant: string | null; permissions: string[] }>('POST', `/companies/${companyId}/api-keys`, body),
    revokeKey: (companyId: string, keyId: string) => p<{ id: string; revokedAt: string }>('POST', `/companies/${companyId}/api-keys/${keyId}/revoke`),
  };
}

/** A product's side, with one company's `lg_…` key. */
export function ledgerClient(c: LedgerConnection & { key: string }) {
  const v = <T>(method: string, path: string, body?: Body, headers?: Record<string, string>) => call<T>(c, c.key, method, `/api/v1${path}`, body, headers);
  return {
    company: () => v<Json>('GET', '/company'),
    accounts: () => v<{ items: Json[] }>('GET', '/accounts'),
    migration: {
      accounts: (body: { accounts: Json[] }) => v<{ created: number; updated: number; openingsNotImported: Json[] }>('PUT', '/migration/accounts', body),
      parties: (body: { kind?: string; parties: Json[] }) => v<{ created: number; updated: number; problems: { ref: string; message: string }[]; openingsNotImported: Json[] }>('PUT', '/migration/parties', body),
      vouchers: (body: { partyKind?: string; vouchers: Json[] }) => v<{ imported: number; skipped: number; problems: { ref: string; number?: string | null; message: string; details?: unknown }[] }>('POST', '/migration/vouchers', body),
      years: (body: { years: Json[] }) => v<{ years: { financialYear: string; status: string }[] }>('PUT', '/migration/years', body),
      finish: () => v<{ series: { type: string; fy: string; last: number }[] }>('POST', '/migration/finish', {}),
      status: () => v<{ vouchers: Record<string, number>; parties: number; years: { financialYear: string; status: string }[] }>('GET', '/migration/status'),
      compare: (body: { asOf: string; from?: string | null; partyKind?: string; accounts: { code: string; debit: string; credit: string }[]; parties?: { ref: string; accountCode: string; balance: string }[] }) =>
        v<{ matches: boolean; asOf: string; from: string | null; totals: Json; accountDiffs: Json[]; partyDiffs: Json[]; partyDiffCount: number }>('POST', '/migration/compare', body),
    },
    vouchers: {
      /** `idempotencyKey`: your record's stable id (e.g. `receipt:<id>`), so a retry never posts twice. */
      create: (body: Json, idempotencyKey?: string) => v<Json & { id: string; number: string | null }>('POST', '/vouchers', body, idempotencyKey ? { 'idempotency-key': idempotencyKey } : undefined),
      get: (id: string) => v<Json>('GET', `/vouchers/${id}`),
      cancelBySource: (body: { type: string; id: string; reason: string }) => v<{ items: Json[] }>('POST', '/vouchers/cancel-by-source', body),
      /**
       * Keep the voucher for one of the product's own records in step with it: send the whole entry as it now stands
       * (lines by account code and partner reference, the product's number and status); Ledger creates, posts,
       * cancels or replaces. A 422 `NOT_IN_LEDGER` lists the accounts / partners to send first.
       */
      syncExternal: (ref: string, body: Json) => v<ExternalResult>('PUT', `/vouchers/external/${encodeURIComponent(ref)}`, body),
      /** The product deleted the record: cancel its voucher (`ABSENT` when there is none). */
      cancelExternal: (ref: string, reason: string) => v<ExternalResult>('POST', `/vouchers/external/${encodeURIComponent(ref)}/cancel`, { reason }),
    },
    /**
     * "Open in Integrata Ledger": a one-time link (two minutes) that signs one of the product's people in to Ledger's
     * screens, read-only. Send the browser to `url` straight away.
     */
    handover: (body: { user: { ref: string; name: string; email?: string | null }; returnUrl?: string | null }) =>
      v<{ url: string; expiresAt: string }>('POST', '/handover', body),
    reports: {
      trialBalance: (asOf: string) => v<Json>('GET', `/reports/trial-balance${q({ asOf })}`),
      /** Each account's posted debits and credits in a period, by code (for products that draw their own statements). */
      accountTotals: (p: { from?: string; to: string }) => v<{ from: string | null; to: string; rows: { code: string; debit: { amount: string }; credit: { amount: string } }[] }>('GET', `/reports/account-totals${q(p)}`),
      /** Posted vouchers with all their lines, optionally only those touching some accounts (codes). */
      vouchers: (p: { from?: string; to?: string; accounts?: string[]; partyKind?: string }) =>
        v<LedgerVouchers>('GET', `/reports/vouchers${q({ ...p, accounts: p.accounts?.join(',') })}`),
      ledger: (p: { accountId: string; partyId?: string; from: string; to: string }) => v<Json>('GET', `/reports/ledger${q(p)}`),
      profitAndLoss: (from: string, to: string) => v<Json>('GET', `/reports/profit-and-loss${q({ from, to })}`),
      balanceSheet: (asOf: string) => v<Json>('GET', `/reports/balance-sheet${q({ asOf })}`),
      dayBook: (from: string, to: string) => v<Json>('GET', `/reports/day-book${q({ from, to })}`),
    },
  };
}
export type LedgerClient = ReturnType<typeof ledgerClient>;
export type LedgerPlatform = ReturnType<typeof ledgerPlatform>;
