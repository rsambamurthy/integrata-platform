/** Security middleware every product uses (Integrata Standard §5.1): headers, no caching of API answers, CSRF guard. */
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import helmet from 'helmet';
import { HttpError } from './http.js';

/**
 * Security headers (helmet) with the Integrata content policy: own scripts only, inline styles allowed (React), images from
 * https and data:, no framing. `extra` adds sources a product needs (e.g. a map tile server).
 */
export function securityHeaders(opts: { extra?: Partial<Record<'img-src' | 'connect-src' | 'script-src' | 'style-src' | 'font-src' | 'frame-src', string[]>>; https?: boolean } = {}): RequestHandler {
  const x = opts.extra ?? {};
  const h = helmet({
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", ...(x['script-src'] ?? [])],
        'style-src': ["'self'", "'unsafe-inline'", ...(x['style-src'] ?? [])],
        'font-src': ["'self'", 'data:', ...(x['font-src'] ?? [])],
        'img-src': ["'self'", 'data:', 'blob:', 'https:', ...(x['img-src'] ?? [])],
        'connect-src': ["'self'", ...(x['connect-src'] ?? [])],
        'frame-src': ["'self'", 'blob:', ...(x['frame-src'] ?? [])],
        'frame-ancestors': ["'none'"],
        'object-src': ["'none'"],
        'upgrade-insecure-requests': opts.https ?? process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  });
  // No camera, microphone, location or payment APIs for any page (helmet doesn't set this one).
  return (req, res, next) => { res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'); h(req, res, next); };
}

/** API answers carry personal and commercial data: never stored by browsers or shared caches. Mount on /api. */
export const noStore: RequestHandler = (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); };

/**
 * CSRF guard for cookie-authenticated APIs: every write (POST, PUT, PATCH, DELETE) must carry an X-Requested-With header,
 * which a cross-site form or image can't add. The product's own fetch() sends it. Mount on /api; `exempt` lists paths
 * (relative to the mount) that don't use cookies — bearer-key APIs, signed webhooks.
 */
export function csrfGuard(opts: { exempt?: (path: string, req: Request) => boolean } = {}): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.get('x-requested-with')) return next();
    if (req.path.startsWith('/v1/')) return next();
    if (opts.exempt?.(req.path, req)) return next();
    next(new HttpError(403, 'Missing X-Requested-With header', undefined, 'CSRF'));
  };
}

/** GET /api/health: 200 when `check` (e.g. a database ping) succeeds, 503 otherwise. Used by Railway and load balancers. */
export function healthHandler(opts: { check?: () => Promise<unknown>; version?: string; info?: Record<string, unknown> } = {}): RequestHandler {
  return async (_req, res) => {
    try { await opts.check?.(); res.json({ ok: true, version: opts.version ?? process.env.APP_VERSION ?? 'dev', ...opts.info }); }
    catch { res.status(503).json({ ok: false, error: 'database unavailable' }); }
  };
}
