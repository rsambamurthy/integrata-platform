/** Errors, async routes, request validation and the one error handler every product uses (Integrata Standard §4.2). */
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { logger as defaultLogger, type Logger } from './logger.js';

/** An error with an HTTP status, a plain-English message, optional details (at most 20 are sent) and a machine code. */
export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown, public code?: string) { super(message); }
}

/** Wrap async route handlers so thrown errors reach the error handler. */
export const ah = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res, next).catch(next); };

/** Check a value against a zod schema; a bad value becomes a 400 listing at most 20 problems. */
export function validate<S extends ZodTypeAny>(schema: S, value: unknown): z.infer<S> {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  throw new HttpError(400, r.error.issues[0]?.message ?? 'Invalid input', r.error.issues.slice(0, 20).map((i) => ({ path: i.path.join('.'), message: i.message })), 'INVALID_INPUT');
}

/** Middleware: validate req.body (and replace it with the parsed value). */
export const body = (schema: ZodTypeAny): RequestHandler => (req, _res, next) => {
  try { req.body = validate(schema, req.body); next(); } catch (e) { next(e); }
};

/**
 * The error handler: { error, details?, code? } with the right status. Unknown errors are logged and answered with a
 * generic 500 (no internals leak). `translate` lets a product answer in the caller's language.
 */
export function errorHandler(opts: { logger?: Logger; translate?: (message: string, req: Request) => string } = {}) {
  const log = opts.logger ?? defaultLogger;
  return (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const tx = (s: string) => (opts.translate ? opts.translate(s, req) : s);
    if (err instanceof ZodError) return res.status(400).json({ error: tx(err.issues[0]?.message ?? 'Invalid input'), details: err.issues.slice(0, 20), code: 'INVALID_INPUT' });
    if (err instanceof HttpError) return res.status(err.status).json({ error: tx(err.message), details: Array.isArray(err.details) ? err.details.slice(0, 20) : err.details, code: err.code });
    const e = err as { type?: string; status?: number; statusCode?: number; message?: string; expose?: boolean };
    if (e?.type === 'entity.too.large') return res.status(413).json({ error: tx('The request is too large.') });
    if (e?.type === 'entity.parse.failed' || e?.type === 'encoding.unsupported' || e?.type === 'charset.unsupported') return res.status(400).json({ error: tx('The request could not be read.') });
    if (err instanceof URIError || (e?.status === 400 && /decode param/i.test(e?.message ?? ''))) return res.status(400).json({ error: tx('The address is not valid.') });
    // Errors that carry their own 4xx status and say they are safe to show (e.g. body-parser, multer).
    const status = e?.status ?? e?.statusCode;
    if (status && status >= 400 && status < 500 && e?.message) return res.status(status).json({ error: tx(e.message) });
    log.error({ err, url: req.originalUrl, method: req.method }, 'unhandled error');
    res.status(500).json({ error: tx('Something went wrong. Please try again.') });
  };
}
