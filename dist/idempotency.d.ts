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
