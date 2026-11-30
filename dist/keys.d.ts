import type { Request, RequestHandler } from 'express';
export declare const hashKey: (key: string) => string;
/** A new key such as `qy_3kf9…`. Show `key` once; store `hash` and `shown` (the first characters, to recognise it). */
export declare function newApiKey(prefix: string): {
    key: string;
    hash: string;
    shown: string;
};
/**
 * Middleware for `/api/v1`: reads the Bearer key, finds its owner with `lookup(hash)` (null = unknown or revoked) and hands
 * it to `attach(req, principal)`. Any failure is a 401 in the standard error shape.
 */
export declare function bearerAuth<P>(opts: {
    prefix: string;
    lookup: (hash: string, req: Request) => Promise<P | null>;
    attach: (req: Request, principal: P) => void;
}): RequestHandler;
