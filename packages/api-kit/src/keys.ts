/**
 * Workspace API keys (Integrata Standard §4.1): `Authorization: Bearer <prefix>_…`, stored only as SHA-256, named and
 * revocable. The product keeps the rows (its own table); the kit makes keys, hashes them and checks requests.
 */
import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ApiError } from './errors.js';

export const hashKey = (key: string) => crypto.createHash('sha256').update(key).digest('hex');

/** A new key such as `qy_3kf9…`. Show `key` once; store `hash` and `shown` (the first characters, to recognise it). */
export function newApiKey(prefix: string) {
  if (!/^[a-z]{2,4}$/.test(prefix)) throw new Error('Key prefix must be 2–4 lower-case letters');
  const key = `${prefix}_${crypto.randomBytes(30).toString('base64url')}`;
  return { key, hash: hashKey(key), shown: key.slice(0, 10) };
}

/**
 * Middleware for `/api/v1`: reads the Bearer key, finds its owner with `lookup(hash)` (null = unknown or revoked) and hands
 * it to `attach(req, principal)`. Any failure is a 401 in the standard error shape.
 */
export function bearerAuth<P>(opts: { prefix: string; lookup: (hash: string, req: Request) => Promise<P | null>; attach: (req: Request, principal: P) => void }): RequestHandler {
  const re = new RegExp(`^Bearer\\s+(${opts.prefix}_[A-Za-z0-9_-]{10,})$`);
  return (req: Request, _res: Response, next: NextFunction) => {
    const m = re.exec(req.get('authorization') ?? '');
    if (!m) return next(new ApiError(401, `Send your API key as: Authorization: Bearer ${opts.prefix}_…`, 'API_KEY_MISSING'));
    opts.lookup(hashKey(m[1]), req)
      .then((p) => { if (!p) return next(new ApiError(401, 'This API key is not valid or has been revoked', 'API_KEY_INVALID')); opts.attach(req, p); next(); })
      .catch(next);
  };
}
