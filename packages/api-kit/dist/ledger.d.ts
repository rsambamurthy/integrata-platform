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
    from: string | null;
    to: string | null;
    truncated: boolean;
    vouchers: {
        id: string;
        number: string | null;
        type: string;
        date: string;
        narration: string;
        externalRef: string | null;
        createdAt: string;
        lines: {
            id: string;
            accountCode: string;
            partyRef: string | null;
            partyName: string | null;
            debit: {
                amount: string;
            };
            credit: {
                amount: string;
            };
            narration: string | null;
        }[];
    }[];
}
export interface ExternalResult {
    result: 'CREATED' | 'UNCHANGED' | 'POSTED' | 'UPDATED' | 'REPLACED' | 'CANCELLED' | 'ABSENT';
    voucher: {
        id: string;
        number: string | null;
        status: string;
    } | null;
}
export declare class LedgerError extends Error {
    status: number;
    code?: string | undefined;
    details?: unknown | undefined;
    constructor(status: number, message: string, code?: string | undefined, details?: unknown | undefined);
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
/** Integratatech's side: companies and the keys products post with. */
export declare function ledgerPlatform(c: LedgerConnection & {
    platformToken: string;
}): {
    createCompany: (body: {
        name: string;
        template: "ASSOCIATION" | "MSME_TRADING";
        legalName?: string | null;
        pan?: string | null;
        stateCode?: string | null;
        fyStartMonth?: number;
        integrataOrgId?: string | null;
    }) => Promise<{
        id: string;
        name: string;
    } & Json>;
    issueKey: (companyId: string, body: {
        name: string;
        product: string;
        productTenant?: string | null;
        permissions?: string[];
    }) => Promise<{
        id: string;
        key: string;
        shown: string;
        product: string;
        productTenant: string | null;
        permissions: string[];
    }>;
    revokeKey: (companyId: string, keyId: string) => Promise<{
        id: string;
        revokedAt: string;
    }>;
};
/** A product's side, with one company's `lg_…` key. */
export declare function ledgerClient(c: LedgerConnection & {
    key: string;
}): {
    company: () => Promise<Json>;
    accounts: () => Promise<{
        items: Json[];
    }>;
    migration: {
        accounts: (body: {
            accounts: Json[];
        }) => Promise<{
            created: number;
            updated: number;
            openingsNotImported: Json[];
        }>;
        parties: (body: {
            kind?: string;
            parties: Json[];
        }) => Promise<{
            created: number;
            updated: number;
            problems: {
                ref: string;
                message: string;
            }[];
            openingsNotImported: Json[];
        }>;
        vouchers: (body: {
            partyKind?: string;
            vouchers: Json[];
        }) => Promise<{
            imported: number;
            skipped: number;
            problems: {
                ref: string;
                number?: string | null;
                message: string;
                details?: unknown;
            }[];
        }>;
        years: (body: {
            years: Json[];
        }) => Promise<{
            years: {
                financialYear: string;
                status: string;
            }[];
        }>;
        finish: () => Promise<{
            series: {
                type: string;
                fy: string;
                last: number;
            }[];
        }>;
        status: () => Promise<{
            vouchers: Record<string, number>;
            parties: number;
            years: {
                financialYear: string;
                status: string;
            }[];
        }>;
        compare: (body: {
            asOf: string;
            from?: string | null;
            partyKind?: string;
            accounts: {
                code: string;
                debit: string;
                credit: string;
            }[];
            parties?: {
                ref: string;
                accountCode: string;
                balance: string;
            }[];
        }) => Promise<{
            matches: boolean;
            asOf: string;
            from: string | null;
            totals: Json;
            accountDiffs: Json[];
            partyDiffs: Json[];
            partyDiffCount: number;
        }>;
    };
    vouchers: {
        /** `idempotencyKey`: your record's stable id (e.g. `receipt:<id>`), so a retry never posts twice. */
        create: (body: Json, idempotencyKey?: string) => Promise<Json & {
            id: string;
            number: string | null;
        }>;
        get: (id: string) => Promise<Json>;
        cancelBySource: (body: {
            type: string;
            id: string;
            reason: string;
        }) => Promise<{
            items: Json[];
        }>;
        /**
         * Keep the voucher for one of the product's own records in step with it: send the whole entry as it now stands
         * (lines by account code and partner reference, the product's number and status); Ledger creates, posts,
         * cancels or replaces. A 422 `NOT_IN_LEDGER` lists the accounts / partners to send first.
         */
        syncExternal: (ref: string, body: Json) => Promise<ExternalResult>;
        /** The product deleted the record: cancel its voucher (`ABSENT` when there is none). */
        cancelExternal: (ref: string, reason: string) => Promise<ExternalResult>;
    };
    /**
     * "Open in Integrata Ledger": a one-time link (two minutes) that signs one of the product's people in to Ledger's
     * screens, read-only. Send the browser to `url` straight away.
     */
    handover: (body: {
        user: {
            ref: string;
            name: string;
            email?: string | null;
        };
        returnUrl?: string | null;
    }) => Promise<{
        url: string;
        expiresAt: string;
    }>;
    reports: {
        trialBalance: (asOf: string) => Promise<Json>;
        /** Each account's posted debits and credits in a period, by code (for products that draw their own statements). */
        accountTotals: (p: {
            from?: string;
            to: string;
        }) => Promise<{
            from: string | null;
            to: string;
            rows: {
                code: string;
                debit: {
                    amount: string;
                };
                credit: {
                    amount: string;
                };
            }[];
        }>;
        /** Posted vouchers with all their lines, optionally only those touching some accounts (codes). */
        vouchers: (p: {
            from?: string;
            to?: string;
            accounts?: string[];
            partyKind?: string;
        }) => Promise<LedgerVouchers>;
        ledger: (p: {
            accountId: string;
            partyId?: string;
            from: string;
            to: string;
        }) => Promise<Json>;
        profitAndLoss: (from: string, to: string) => Promise<Json>;
        balanceSheet: (asOf: string) => Promise<Json>;
        dayBook: (from: string, to: string) => Promise<Json>;
    };
};
export type LedgerClient = ReturnType<typeof ledgerClient>;
export type LedgerPlatform = ReturnType<typeof ledgerPlatform>;
export {};
