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
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { ApiError } from './errors.js';
import { verifyWebhook, type EventEnvelope, type VerifyResult, EVENT_NAME } from './events.js';
import { EVENT_DATA } from './contracts.js';

export const Envelope = z.object({
  id: z.string().min(1).max(100), event: z.string().regex(EVENT_NAME).max(100), product: z.string().min(1).max(40),
  tenant: z.string().min(1).max(100), occurredAt: z.string().max(40), data: z.unknown(),
});

export interface InboundLink { secret: string }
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

const REASONS: Record<Exclude<VerifyResult, { ok: true }>['reason'], string> = {
  MISSING_HEADERS: 'The X-Integrata-* headers are missing',
  STALE: 'The delivery is too old (check the sender’s clock)',
  BAD_SIGNATURE: 'The signature does not match. Check the signing secret.',
};

const issues = (e: z.ZodError) => e.issues.slice(0, 20).map((i) => ({ path: i.path, message: i.message }));

export function inboundEvents<L extends InboundLink>(o: InboundOptions<L>): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = String(req.params[o.param ?? 'token'] ?? '');
      const link = /^[A-Za-z0-9_-]{16,100}$/.test(token) ? await o.findLink(token, req) : null;
      if (!link) throw new ApiError(404, 'Unknown address', 'NO_LINK');
      const raw: Buffer | undefined = (req as Request & { rawBody?: Buffer }).rawBody ?? (Buffer.isBuffer(req.body) ? req.body : undefined);
      if (!raw) throw new ApiError(400, 'The raw request body is not available', 'NO_RAW_BODY');
      const v = verifyWebhook({ secret: link.secret, body: raw, header: (n) => req.get(n) });
      if (!v.ok) throw new ApiError(401, REASONS[v.reason], v.reason);
      let body: unknown = req.body;
      if (Buffer.isBuffer(body)) { try { body = JSON.parse(raw.toString('utf8')); } catch { throw new ApiError(400, 'The body is not JSON', 'INVALID_INPUT'); } }
      const env = Envelope.safeParse(body);
      if (!env.success) throw new ApiError(422, 'The body is not an Integrata event envelope', 'BAD_ENVELOPE', issues(env.error));
      if (env.data.event !== v.event) throw new ApiError(422, 'X-Integrata-Event does not match the envelope', 'BAD_ENVELOPE');
      const contract = (EVENT_DATA as Record<string, z.ZodTypeAny>)[env.data.event];
      let data: unknown = env.data.data;
      if (contract) {
        const d = contract.safeParse(data);
        if (!d.success) throw new ApiError(422, `The data does not match the ${env.data.event} contract`, 'BAD_EVENT_DATA', issues(d.error));
        data = d.data;
      }
      const result = await o.apply(link, { ...env.data, data } as EventEnvelope, v.delivery, req);
      await o.touched?.(link);
      res.json({ received: true, ...result });
    } catch (e) { next(e); }
  };
}

/**
 * After one delivery attempt: the next state for the product's delivery log. `attempts` counts this one.
 * Retries follow RETRY_DELAYS, then GAVE_UP.
 */
export function deliveryOutcome(attempts: number, ok: boolean, delays: readonly number[], now = Date.now()) {
  if (ok) return { status: 'SENT' as const, nextAttemptAt: null };
  const wait = delays[attempts - 1];
  return wait === undefined ? { status: 'GAVE_UP' as const, nextAttemptAt: null } : { status: 'FAILED' as const, nextAttemptAt: new Date(now + wait * 1000) };
}
