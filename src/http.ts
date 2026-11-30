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
 * The error handler: { error, details? (max 20), code? } with the right status. Unknown errors are logged and answered
 * with a generic 500 (no internals leak).
 * - `translate` answers in the caller's language (the message and each detail's `message` / `label`).
 * - `map` turns a product's own errors into an HttpError first (return undefined to leave one alone).
 */
export function errorHandler(opts: {
  logger?: Logger;
  translate?: (message: string, req: Request) => string;
  map?: (err: unknown, req: Request) => HttpError | undefined;
} = {}) {
  const log = opts.logger ?? defaultLogger;
  return (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const tx = (s: string) => (opts.translate ? opts.translate(s, req) : s);
    const txDetails = (d: unknown) => {
      if (!Array.isArray(d)) return d;
      const list = d.slice(0, 20);
      if (!opts.translate) return list;
      return list.map((x) => (x && typeof x === 'object'
        ? { ...x, ...(typeof (x as any).message === 'string' ? { message: tx((x as any).message) } : {}), ...(typeof (x as any).label === 'string' ? { label: tx((x as any).label) } : {}) }
        : x));
    };
    const mapped = opts.map?.(err, req);
    if (mapped) err = mapped;
    if (err instanceof ZodError) return res.status(400).json({ error: tx(err.issues[0]?.message ?? 'Invalid input'), details: txDetails(err.issues), code: 'INVALID_INPUT' });
    if (err instanceof HttpError) return res.status(err.status).json({ error: tx(err.message), details: txDetails(err.details), code: err.code });
    const e = err as { name?: string; code?: string; type?: string; status?: number; statusCode?: number; message?: string };
    // Upload problems (multer): too large, too many files, unexpected field.
    if (e?.name === 'MulterError') return res.status(400).json({ error: tx(e.code === 'LIMIT_FILE_SIZE' ? 'The file is too large.' : e.message ?? 'The upload could not be read.') });
    if (e?.type === 'entity.too.large') return res.status(413).json({ error: tx('The request is too large.') });
    if (e?.type === 'entity.parse.failed' || e?.type === 'encoding.unsupported' || e?.type === 'charset.unsupported') return res.status(400).json({ error: tx('The request could not be read.') });
    if (err instanceof URIError || (e?.status === 400 && /decode param/i.test(e?.message ?? ''))) return res.status(400).json({ error: tx('The address is not valid.') });
    // Errors that carry their own 4xx status are the caller's mistake and safe to show (e.g. the API kit's ApiError,
    // which also carries a code and details).
    const status = e?.status ?? e?.statusCode;
    if (status && status >= 400 && status < 500 && e?.message) {
      const x = err as { code?: unknown; details?: unknown };
      return res.status(status).json({ error: tx(e.message), ...(typeof x.code === 'string' ? { code: x.code } : {}), ...(x.details !== undefined ? { details: txDetails(x.details) } : {}) });
    }
    log.error({ err, url: req.originalUrl, method: req.method }, 'unhandled error');
    res.status(500).json({ error: tx('Something went wrong. Please try again.') });
  };
}
