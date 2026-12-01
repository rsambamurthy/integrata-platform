import { z } from 'zod';
import { ApiError } from './errors.js';
import { verifyWebhook, EVENT_NAME } from './events.js';
import { EVENT_DATA } from './contracts.js';
export const Envelope = z.object({
    id: z.string().min(1).max(100), event: z.string().regex(EVENT_NAME).max(100), product: z.string().min(1).max(40),
    tenant: z.string().min(1).max(100), occurredAt: z.string().max(40), data: z.unknown(),
});
const REASONS = {
    MISSING_HEADERS: 'The X-Integrata-* headers are missing',
    STALE: 'The delivery is too old (check the sender’s clock)',
    BAD_SIGNATURE: 'The signature does not match. Check the signing secret.',
};
const issues = (e) => e.issues.slice(0, 20).map((i) => ({ path: i.path, message: i.message }));
export function inboundEvents(o) {
    return async (req, res, next) => {
        try {
            const token = String(req.params[o.param ?? 'token'] ?? '');
            const link = /^[A-Za-z0-9_-]{16,100}$/.test(token) ? await o.findLink(token, req) : null;
            if (!link)
                throw new ApiError(404, 'Unknown address', 'NO_LINK');
            const raw = req.rawBody ?? (Buffer.isBuffer(req.body) ? req.body : undefined);
            if (!raw)
                throw new ApiError(400, 'The raw request body is not available', 'NO_RAW_BODY');
            const v = verifyWebhook({ secret: link.secret, body: raw, header: (n) => req.get(n) });
            if (!v.ok)
                throw new ApiError(401, REASONS[v.reason], v.reason);
            let body = req.body;
            if (Buffer.isBuffer(body)) {
                try {
                    body = JSON.parse(raw.toString('utf8'));
                }
                catch {
                    throw new ApiError(400, 'The body is not JSON', 'INVALID_INPUT');
                }
            }
            const env = Envelope.safeParse(body);
            if (!env.success)
                throw new ApiError(422, 'The body is not an Integrata event envelope', 'BAD_ENVELOPE', issues(env.error));
            if (env.data.event !== v.event)
                throw new ApiError(422, 'X-Integrata-Event does not match the envelope', 'BAD_ENVELOPE');
            const contract = EVENT_DATA[env.data.event];
            let data = env.data.data;
            if (contract) {
                const d = contract.safeParse(data);
                if (!d.success)
                    throw new ApiError(422, `The data does not match the ${env.data.event} contract`, 'BAD_EVENT_DATA', issues(d.error));
                data = d.data;
            }
            const result = await o.apply(link, { ...env.data, data }, v.delivery, req);
            await o.touched?.(link);
            res.json({ received: true, ...result });
        }
        catch (e) {
            next(e);
        }
    };
}
/**
 * After one delivery attempt: the next state for the product's delivery log. `attempts` counts this one.
 * Retries follow RETRY_DELAYS, then GAVE_UP.
 */
export function deliveryOutcome(attempts, ok, delays, now = Date.now()) {
    if (ok)
        return { status: 'SENT', nextAttemptAt: null };
    const wait = delays[attempts - 1];
    return wait === undefined ? { status: 'GAVE_UP', nextAttemptAt: null } : { status: 'FAILED', nextAttemptAt: new Date(now + wait * 1000) };
}
