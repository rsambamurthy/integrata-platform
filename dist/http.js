import { ZodError } from 'zod';
import { logger as defaultLogger } from './logger.js';
/** An error with an HTTP status, a plain-English message, optional details (at most 20 are sent) and a machine code. */
export class HttpError extends Error {
    status;
    details;
    code;
    constructor(status, message, details, code) {
        super(message);
        this.status = status;
        this.details = details;
        this.code = code;
    }
}
/** Wrap async route handlers so thrown errors reach the error handler. */
export const ah = (fn) => (req, res, next) => { fn(req, res, next).catch(next); };
/** Check a value against a zod schema; a bad value becomes a 400 listing at most 20 problems. */
export function validate(schema, value) {
    const r = schema.safeParse(value);
    if (r.success)
        return r.data;
    throw new HttpError(400, r.error.issues[0]?.message ?? 'Invalid input', r.error.issues.slice(0, 20).map((i) => ({ path: i.path.join('.'), message: i.message })), 'INVALID_INPUT');
}
/** Middleware: validate req.body (and replace it with the parsed value). */
export const body = (schema) => (req, _res, next) => {
    try {
        req.body = validate(schema, req.body);
        next();
    }
    catch (e) {
        next(e);
    }
};
/**
 * The error handler: { error, details? (max 20), code? } with the right status. Unknown errors are logged and answered
 * with a generic 500 (no internals leak).
 * - `translate` answers in the caller's language (the message and each detail's `message` / `label`).
 * - `map` turns a product's own errors into an HttpError first (return undefined to leave one alone).
 */
export function errorHandler(opts = {}) {
    const log = opts.logger ?? defaultLogger;
    return (err, req, res, _next) => {
        const tx = (s) => (opts.translate ? opts.translate(s, req) : s);
        const txDetails = (d) => {
            if (!Array.isArray(d))
                return d;
            const list = d.slice(0, 20);
            if (!opts.translate)
                return list;
            return list.map((x) => (x && typeof x === 'object'
                ? { ...x, ...(typeof x.message === 'string' ? { message: tx(x.message) } : {}), ...(typeof x.label === 'string' ? { label: tx(x.label) } : {}) }
                : x));
        };
        const mapped = opts.map?.(err, req);
        if (mapped)
            err = mapped;
        if (err instanceof ZodError)
            return res.status(400).json({ error: tx(err.issues[0]?.message ?? 'Invalid input'), details: txDetails(err.issues), code: 'INVALID_INPUT' });
        if (err instanceof HttpError)
            return res.status(err.status).json({ error: tx(err.message), details: txDetails(err.details), code: err.code });
        const e = err;
        // Upload problems (multer): too large, too many files, unexpected field.
        if (e?.name === 'MulterError')
            return res.status(400).json({ error: tx(e.code === 'LIMIT_FILE_SIZE' ? 'The file is too large.' : e.message ?? 'The upload could not be read.') });
        if (e?.type === 'entity.too.large')
            return res.status(413).json({ error: tx('The request is too large.') });
        if (e?.type === 'entity.parse.failed' || e?.type === 'encoding.unsupported' || e?.type === 'charset.unsupported')
            return res.status(400).json({ error: tx('The request could not be read.') });
        if (err instanceof URIError || (e?.status === 400 && /decode param/i.test(e?.message ?? '')))
            return res.status(400).json({ error: tx('The address is not valid.') });
        // Errors that carry their own 4xx status are the caller's mistake and safe to show (e.g. the API kit's ApiError,
        // which also carries a code and details).
        const status = e?.status ?? e?.statusCode;
        if (status && status >= 400 && status < 500 && e?.message) {
            const x = err;
            return res.status(status).json({ error: tx(e.message), ...(typeof x.code === 'string' ? { code: x.code } : {}), ...(x.details !== undefined ? { details: txDetails(x.details) } : {}) });
        }
        log.error({ err, url: req.originalUrl, method: req.method }, 'unhandled error');
        res.status(500).json({ error: tx('Something went wrong. Please try again.') });
    };
}
