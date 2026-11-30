/** Errors, async routes, request validation and the one error handler every product uses (Integrata Standard §4.2). */
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { type ZodTypeAny, type z } from 'zod';
import { type Logger } from './logger.js';
/** An error with an HTTP status, a plain-English message, optional details (at most 20 are sent) and a machine code. */
export declare class HttpError extends Error {
    status: number;
    details?: unknown | undefined;
    code?: string | undefined;
    constructor(status: number, message: string, details?: unknown | undefined, code?: string | undefined);
}
/** Wrap async route handlers so thrown errors reach the error handler. */
export declare const ah: (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => RequestHandler;
/** Check a value against a zod schema; a bad value becomes a 400 listing at most 20 problems. */
export declare function validate<S extends ZodTypeAny>(schema: S, value: unknown): z.infer<S>;
/** Middleware: validate req.body (and replace it with the parsed value). */
export declare const body: (schema: ZodTypeAny) => RequestHandler;
/**
 * The error handler: { error, details?, code? } with the right status. Unknown errors are logged and answered with a
 * generic 500 (no internals leak). `translate` lets a product answer in the caller's language.
 */
export declare function errorHandler(opts?: {
    logger?: Logger;
    translate?: (message: string, req: Request) => string;
}): (err: unknown, req: Request, res: Response, _next: NextFunction) => Response<any, Record<string, any>> | undefined;
