/**
 * Small in-memory rate limiter (Integrata Standard §5.1), lifted from Quayly. Limits are per instance: with several replicas
 * each one counts on its own, which is enough to slow down guessing. Answers 429 with Retry-After.
 */
import type { Request, RequestHandler } from 'express';
/** At most `max` requests per `windowMs` for each key (default: caller's address + path). */
export declare function rateLimit({ windowMs, max, key, message }?: {
    windowMs?: number;
    max?: number;
    key?: (req: Request) => string;
    message?: string;
}): RequestHandler;
/**
 * Counts only failures (e.g. wrong passwords for one account from any address): `check` refuses once `max` failures were
 * recorded in the window, `fail(key)` records one, `clear(key)` forgets them after a success.
 */
export declare function failureLimit({ windowMs, max }?: {
    windowMs?: number;
    max?: number;
}): {
    blocked: (k: string) => boolean;
    fail: (k: string) => void;
    clear: (k: string) => void;
};
