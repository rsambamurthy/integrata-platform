import { type TargetRules } from './target.js';
export interface EventEnvelope<T = unknown> {
    id: string;
    event: string;
    product: string;
    tenant: string;
    occurredAt: string;
    data: T;
}
export declare const newEventId: () => string;
/** Event names are `object.past_tense_verb` in snake case, e.g. purchase_order.issued. */
export declare const EVENT_NAME: RegExp;
export declare function envelope<T>(e: {
    event: string;
    product: string;
    tenant: string;
    data: T;
    id?: string;
    occurredAt?: Date | string;
}): EventEnvelope<T>;
export declare const signature: (secret: string, timestamp: string, body: string) => string;
/** Headers for one delivery of `body` (the exact JSON string that is sent). */
export declare function webhookHeaders(o: {
    secret: string;
    body: string;
    event: string;
    delivery: string;
    product: string;
    timestamp?: number;
    legacy?: string;
}): Record<string, string>;
export type VerifyResult = {
    ok: true;
    event: string;
    delivery: string;
    timestamp: number;
} | {
    ok: false;
    reason: 'MISSING_HEADERS' | 'STALE' | 'BAD_SIGNATURE';
};
/**
 * For receivers: check a delivery's signature over the raw body, and that it was signed within `toleranceSeconds`
 * (default 5 minutes) so an old delivery can't be replayed. `header(name)` reads a request header.
 */
export declare function verifyWebhook(o: {
    secret: string;
    body: string | Buffer;
    header: (name: string) => string | undefined;
    toleranceSeconds?: number;
    now?: number;
}): VerifyResult;
/** A new signing secret to show once (`whsec_…`). */
export declare const newSigningSecret: () => string;
export interface DeliveryResult {
    ok: boolean;
    status: number | null;
    response: string | null;
    error: string | null;
    ms: number;
}
/**
 * POST one delivery to a safe address (target.ts: https and public addresses in production); 2xx is success. Never throws:
 * the result says what happened, for the product's delivery log and retries (with its job queue).
 */
export declare function postWebhook(url: string, body: string, headers: Record<string, string>, opts?: {
    timeoutMs?: number;
} & TargetRules): Promise<DeliveryResult>;
/** Seconds to wait before retry `attempt` (1, 2, 3…): 1 min, 5 min, 30 min, 2 h, 6 h, then stop. */
export declare const RETRY_DELAYS: number[];
export declare const retryDelay: (attempt: number) => number;
