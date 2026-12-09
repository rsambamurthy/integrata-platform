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
export class LedgerError extends Error {
    status;
    code;
    details;
    constructor(status, message, code, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
        this.name = 'LedgerError';
    }
}
async function call(c, auth, method, path, body, headers = {}) {
    const f = c.fetch ?? fetch;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), c.timeoutMs ?? 30_000);
    let res;
    try {
        res = await f(`${c.url.replace(/\/+$/, '')}${path}`, {
            method,
            headers: { authorization: `Bearer ${auth}`, accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: ctrl.signal,
        });
    }
    catch (e) {
        throw new LedgerError(0, `Integrata Ledger could not be reached: ${e.name === 'AbortError' ? 'timed out' : e.message}`, 'LEDGER_UNREACHABLE');
    }
    finally {
        clearTimeout(timer);
    }
    const text = await res.text();
    let data = undefined;
    try {
        data = text ? JSON.parse(text) : undefined;
    }
    catch {
        data = text;
    }
    if (!res.ok) {
        const d = (data ?? {});
        throw new LedgerError(res.status, d.error ?? d.message ?? `Integrata Ledger answered ${res.status}`, d.code, d.details);
    }
    return data;
}
const q = (params) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
        if (v !== undefined && v !== null && v !== '')
            s.set(k, String(v));
    const t = s.toString();
    return t ? `?${t}` : '';
};
/** Integratatech's side: companies and the keys products post with. */
export function ledgerPlatform(c) {
    const p = (method, path, body) => call(c, c.platformToken, method, `/api/platform${path}`, body);
    return {
        createCompany: (body) => p('POST', '/companies', body),
        issueKey: (companyId, body) => p('POST', `/companies/${companyId}/api-keys`, body),
        revokeKey: (companyId, keyId) => p('POST', `/companies/${companyId}/api-keys/${keyId}/revoke`),
    };
}
/** A product's side, with one company's `lg_…` key. */
export function ledgerClient(c) {
    const v = (method, path, body, headers) => call(c, c.key, method, `/api/v1${path}`, body, headers);
    return {
        company: () => v('GET', '/company'),
        accounts: () => v('GET', '/accounts'),
        migration: {
            accounts: (body) => v('PUT', '/migration/accounts', body),
            parties: (body) => v('PUT', '/migration/parties', body),
            vouchers: (body) => v('POST', '/migration/vouchers', body),
            years: (body) => v('PUT', '/migration/years', body),
            finish: () => v('POST', '/migration/finish', {}),
            status: () => v('GET', '/migration/status'),
            compare: (body) => v('POST', '/migration/compare', body),
        },
        vouchers: {
            /** `idempotencyKey`: your record's stable id (e.g. `receipt:<id>`), so a retry never posts twice. */
            create: (body, idempotencyKey) => v('POST', '/vouchers', body, idempotencyKey ? { 'idempotency-key': idempotencyKey } : undefined),
            get: (id) => v('GET', `/vouchers/${id}`),
            cancelBySource: (body) => v('POST', '/vouchers/cancel-by-source', body),
            /**
             * Keep the voucher for one of the product's own records in step with it: send the whole entry as it now stands
             * (lines by account code and partner reference, the product's number and status); Ledger creates, posts,
             * cancels or replaces. A 422 `NOT_IN_LEDGER` lists the accounts / partners to send first.
             */
            syncExternal: (ref, body) => v('PUT', `/vouchers/external/${encodeURIComponent(ref)}`, body),
            /** The product deleted the record: cancel its voucher (`ABSENT` when there is none). */
            cancelExternal: (ref, reason) => v('POST', `/vouchers/external/${encodeURIComponent(ref)}/cancel`, { reason }),
        },
        /**
         * "Open in Integrata Ledger": a one-time link (two minutes) that signs one of the product's people in to Ledger's
         * screens, read-only. Send the browser to `url` straight away.
         */
        handover: (body) => v('POST', '/handover', body),
        reports: {
            trialBalance: (asOf) => v('GET', `/reports/trial-balance${q({ asOf })}`),
            /** Each account's posted debits and credits in a period, by code (for products that draw their own statements). */
            accountTotals: (p) => v('GET', `/reports/account-totals${q(p)}`),
            /** Posted vouchers with all their lines, optionally only those touching some accounts (codes). */
            vouchers: (p) => v('GET', `/reports/vouchers${q({ ...p, accounts: p.accounts?.join(',') })}`),
            ledger: (p) => v('GET', `/reports/ledger${q(p)}`),
            profitAndLoss: (from, to) => v('GET', `/reports/profit-and-loss${q({ from, to })}`),
            balanceSheet: (asOf) => v('GET', `/reports/balance-sheet${q({ asOf })}`),
            dayBook: (from, to) => v('GET', `/reports/day-book${q({ from, to })}`),
        },
    };
}
