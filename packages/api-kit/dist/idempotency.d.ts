import type { Request, RequestHandler } from 'express';
export interface IdempotencyRecord {
    requestHash: string;
    status: number | null;
    body: unknown;
    createdAt: Date;
}
export interface IdempotencyStore {
    get(scope: string, key: string): Promise<IdempotencyRecord | null>;
    /** Claim the key; false when someone already holds it. */
    begin(scope: string, key: string, requestHash: string): Promise<boolean>;
    finish(scope: string, key: string, status: number, body: unknown): Promise<void>;
    /** Drop a claim whose request failed with a server error, so it can be tried again. */
    release(scope: string, key: string): Promise<void>;
}
export declare function idempotency(opts: {
    store: IdempotencyStore;
    scope: (req: Request) => string;
    ttlHours?: number;
}): RequestHandler;
export declare function memoryStore(): IdempotencyStore;
/** Anything with pg's `query(text, params)`: a pg Pool, a client, or a wrapper. */
export type SqlQuery = (text: string, params: unknown[]) => Promise<{
    rows: Record<string, unknown>[];
    rowCount?: number | null;
}>;
/** The table `sqlStore` uses; run once in a migration (the scope is the workspace / company id). */
export declare const IDEMPOTENCY_TABLE_SQL = "CREATE TABLE IF NOT EXISTS api_idempotency (\n  scope text NOT NULL,\n  key text NOT NULL,\n  request_hash text NOT NULL,\n  status integer,\n  body jsonb,\n  created_at timestamptz NOT NULL DEFAULT now(),\n  PRIMARY KEY (scope, key)\n)";
/**
 * The Idempotency-Key store in PostgreSQL (table `api_idempotency`, see IDEMPOTENCY_TABLE_SQL), for any product that
 * has a pg pool. `sweep()` drops answers older than 25 hours; run it from a daily job.
 */
export declare function sqlStore(query: SqlQuery, table?: string): IdempotencyStore & {
    sweep(): Promise<void>;
};
