/** Security middleware every product uses (Integrata Standard §5.1): headers, no caching of API answers, CSRF guard. */
import type { Request, RequestHandler } from 'express';
/**
 * Security headers (helmet) with the Integrata content policy: own scripts only, inline styles allowed (React), images from
 * https and data:, no framing. `extra` adds sources a product needs (e.g. a map tile server).
 */
export declare function securityHeaders(opts?: {
    extra?: Partial<Record<'img-src' | 'connect-src' | 'script-src' | 'style-src' | 'font-src' | 'frame-src', string[]>>;
    https?: boolean;
}): RequestHandler;
/** API answers carry personal and commercial data: never stored by browsers or shared caches. Mount on /api. */
export declare const noStore: RequestHandler;
/**
 * CSRF guard for cookie-authenticated APIs: every write (POST, PUT, PATCH, DELETE) must carry an X-Requested-With header,
 * which a cross-site form or image can't add. The product's own fetch() sends it. Mount on /api; `exempt` lists paths
 * (relative to the mount) that don't use cookies — bearer-key APIs, signed webhooks.
 */
export declare function csrfGuard(opts?: {
    exempt?: (path: string, req: Request) => boolean;
}): RequestHandler;
/** GET /api/health: 200 when `check` (e.g. a database ping) succeeds, 503 otherwise. Used by Railway and load balancers. */
export declare function healthHandler(opts?: {
    check?: () => Promise<unknown>;
    version?: string;
    info?: Record<string, unknown>;
}): RequestHandler;
