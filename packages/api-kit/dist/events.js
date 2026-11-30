/**
 * Events between products and to customers' systems (§4.3): one envelope, and HMAC-signed headers
 * `X-Integrata-Signature: sha256=HMAC(secret, timestamp + "." + body)`. A product may also send its older header names
 * (`legacy: 'VendorGate'` adds `X-VendorGate-*` with the same values) until its customers have moved.
 */
import crypto from 'node:crypto';
import { checkTarget, TARGET_MESSAGES } from './target.js';
export const newEventId = () => `evt_${crypto.randomBytes(12).toString('base64url')}`;
/** Event names are `object.past_tense_verb` in snake case, e.g. purchase_order.issued. */
export const EVENT_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
export function envelope(e) {
    if (!EVENT_NAME.test(e.event))
        throw new Error(`Event name must look like object.past_tense_verb: ${e.event}`);
    const at = e.occurredAt instanceof Date ? e.occurredAt.toISOString() : e.occurredAt ?? new Date().toISOString();
    return { id: e.id ?? newEventId(), event: e.event, product: e.product, tenant: e.tenant, occurredAt: at, data: e.data };
}
export const signature = (secret, timestamp, body) => crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
/** Headers for one delivery of `body` (the exact JSON string that is sent). */
export function webhookHeaders(o) {
    const ts = String(o.timestamp ?? Math.floor(Date.now() / 1000));
    const sig = `sha256=${signature(o.secret, ts, o.body)}`;
    const h = {
        'Content-Type': 'application/json', 'User-Agent': `${o.product}-webhook/1`,
        'X-Integrata-Event': o.event, 'X-Integrata-Delivery': o.delivery, 'X-Integrata-Timestamp': ts, 'X-Integrata-Signature': sig,
    };
    if (o.legacy)
        Object.assign(h, { [`X-${o.legacy}-Event`]: o.event, [`X-${o.legacy}-Delivery`]: o.delivery, [`X-${o.legacy}-Timestamp`]: ts, [`X-${o.legacy}-Signature`]: sig });
    return h;
}
/**
 * For receivers: check a delivery's signature over the raw body, and that it was signed within `toleranceSeconds`
 * (default 5 minutes) so an old delivery can't be replayed. `header(name)` reads a request header.
 */
export function verifyWebhook(o) {
    const ts = o.header('x-integrata-timestamp'), sig = o.header('x-integrata-signature'), event = o.header('x-integrata-event'), delivery = o.header('x-integrata-delivery');
    if (!ts || !sig || !event || !delivery || !/^\d+$/.test(ts))
        return { ok: false, reason: 'MISSING_HEADERS' };
    const now = Math.floor((o.now ?? Date.now()) / 1000);
    if (Math.abs(now - Number(ts)) > (o.toleranceSeconds ?? 300))
        return { ok: false, reason: 'STALE' };
    const want = Buffer.from(`sha256=${signature(o.secret, ts, typeof o.body === 'string' ? o.body : o.body.toString('utf8'))}`);
    const got = Buffer.from(sig);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got))
        return { ok: false, reason: 'BAD_SIGNATURE' };
    return { ok: true, event, delivery, timestamp: Number(ts) };
}
/** A new signing secret to show once (`whsec_…`). */
export const newSigningSecret = () => `whsec_${crypto.randomBytes(24).toString('base64url')}`;
/**
 * POST one delivery to a safe address (target.ts: https and public addresses in production); 2xx is success. Never throws:
 * the result says what happened, for the product's delivery log and retries (with its job queue).
 */
export async function postWebhook(url, body, headers, opts = {}) {
    const t0 = Date.now();
    const bad = await checkTarget(url, opts);
    if (bad)
        return { ok: false, status: null, response: null, error: TARGET_MESSAGES[bad], ms: 0 };
    const u = new URL(url);
    try {
        const r = await fetch(u, { method: 'POST', body, headers, redirect: 'manual', signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000) });
        const text = (await r.text().catch(() => '')).slice(0, 500);
        return { ok: r.ok, status: r.status, response: text || null, error: r.ok ? null : `The receiver answered ${r.status}`, ms: Date.now() - t0 };
    }
    catch (e) {
        const msg = e?.name === 'TimeoutError' ? 'The receiver did not answer in time' : `Could not reach the receiver: ${e?.message ?? e}`;
        return { ok: false, status: null, response: null, error: msg.slice(0, 300), ms: Date.now() - t0 };
    }
}
/** Seconds to wait before retry `attempt` (1, 2, 3…): 1 min, 5 min, 30 min, 2 h, 6 h, then stop. */
export const RETRY_DELAYS = [60, 300, 1800, 7200, 21600];
export const retryDelay = (attempt) => RETRY_DELAYS[attempt - 1] ?? null;
