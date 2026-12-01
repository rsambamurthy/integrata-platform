/**
 * Receiving events from another Integrata product (§4.4) at an address of the form /api/v1/inbound/<product>/<token>:
 * no API key — the token finds the link (and its workspace), the link's secret checks the X-Integrata-* signature over the
 * raw body (5-minute window), the envelope is checked, and data of a known event is checked against its shared contract
 * (EVENT_DATA) before the product's `apply` runs. `apply` must apply each delivery id once and return what happened (it
 * is shown in the sender's delivery log). Unknown events are passed to `apply` too, so a product can ignore them.
 *
 * The raw body is needed: mount express.json({ verify: (req, _res, buf) => { req.rawBody = buf } }), or express.raw() on
 * this path (the body is then parsed here).
 */
import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import { type EventEnvelope } from './events.js';
export declare const Envelope: z.ZodObject<{
    id: z.ZodString;
    event: z.ZodString;
    product: z.ZodString;
    tenant: z.ZodString;
    occurredAt: z.ZodString;
    data: z.ZodUnknown;
}, "strip", z.ZodTypeAny, {
    id: string;
    event: string;
    product: string;
    tenant: string;
    occurredAt: string;
    data?: unknown;
}, {
    id: string;
    event: string;
    product: string;
    tenant: string;
    occurredAt: string;
    data?: unknown;
}>;
export interface InboundLink {
    secret: string;
}
export interface InboundOptions<L extends InboundLink> {
    /** The link for an address token, or null (answers 404 NO_LINK). May throw an ApiError (e.g. 403 workspace not active). */
    findLink: (token: string, req: Request) => Promise<L | null>;
    /** Apply one verified, checked event. `delivery` is X-Integrata-Delivery: apply each one once. */
    apply: (link: L, env: EventEnvelope, delivery: string, req: Request) => Promise<Record<string, unknown>>;
    /** Called after a good delivery (e.g. to record when the link was last used). */
    touched?: (link: L) => Promise<void>;
    /** Route parameter holding the token (default `token`). */
    param?: string;
}
export declare function inboundEvents<L extends InboundLink>(o: InboundOptions<L>): RequestHandler;
/**
 * After one delivery attempt: the next state for the product's delivery log. `attempts` counts this one.
 * Retries follow RETRY_DELAYS, then GAVE_UP.
 */
export declare function deliveryOutcome(attempts: number, ok: boolean, delays: readonly number[], now?: number): {
    status: "SENT";
    nextAttemptAt: null;
} | {
    status: "GAVE_UP";
    nextAttemptAt: null;
} | {
    status: "FAILED";
    nextAttemptAt: Date;
};
