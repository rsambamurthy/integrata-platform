import type { Request, RequestHandler, Response } from 'express';
import type { SqlClient } from './migrations.js';
export interface SignedIn {
    /** SHA-256 of the cookie token (safe to log and to show as a device id). */
    id: string;
    userId: string;
    tenantId: string | null;
    mfaDone: boolean;
    /** How the person proved who they are: `pwd`, `otp`, `integrata`, `sso`… */
    amr: string[];
    /** Signed in through Integrata or another single sign-on. */
    sso: boolean;
    /** A platform (Integrata staff) session rather than a workspace one. */
    platform: boolean;
    createdAt: Date;
    lastSeenAt: Date;
    userAgent: string;
}
declare global {
    namespace Express {
        interface Request {
            signedIn?: SignedIn;
        }
    }
}
export interface SessionOptions {
    db: SqlClient;
    /** Cookie name, one per product and area (e.g. `dm_session`, `dm_platform`). */
    cookieName: string;
    /** Send the cookie over HTTPS only (true in production). */
    secure: boolean;
    /** Longest life of a session (default 14 days). */
    lifetimeMs?: number;
    /** A session not used for this long ends (default 3 days). */
    idleMs?: number;
}
export interface StartOptions {
    userId: string;
    tenantId?: string | null;
    mfaDone: boolean;
    amr?: string[];
    sso?: boolean;
    platform?: boolean;
}
export interface Sessions {
    cookieName: string;
    /** Sign the browser in (ending the session it had). */
    start(req: Request, res: Response, opts: StartOptions): Promise<SignedIn>;
    /** The session for this request, or undefined (none, unknown, expired or idle). */
    load(req: Request): Promise<SignedIn | undefined>;
    /** Same, from a cookie value. */
    fromToken(token: string | undefined): Promise<SignedIn | undefined>;
    finishTwoStep(id: string, amr: string[]): Promise<void>;
    /** Move the session to another workspace the person belongs to (the caller checks membership). */
    switchTenant(id: string, tenantId: string): Promise<void>;
    /** Sign this browser out. */
    end(req: Request, res: Response): Promise<void>;
    /** Sign a person out on every device, optionally keeping one session. Returns how many ended. */
    endAllFor(userId: string, opts?: {
        except?: string;
    }): Promise<number>;
    /** The person's signed-in devices, newest first. */
    listFor(userId: string): Promise<SignedIn[]>;
    /** Delete expired rows (run daily from a job). */
    purgeExpired(): Promise<number>;
    /**
     * Middleware: 401 `SIGNED_OUT` without a session, 401 `TWO_STEP_PENDING` before two-step is done (unless
     * `allowPendingTwoStep`), 403 for the wrong kind of session (`platform`). Sets `req.signedIn`.
     */
    require(opts?: {
        allowPendingTwoStep?: boolean;
        platform?: boolean;
    }): RequestHandler;
}
export declare const sha256: (s: string) => string;
export declare const newToken: () => string;
/** A cookie's value from the request header (no cookie-parser needed). */
export declare function readCookie(req: Request, name: string): string | undefined;
export declare function createSessions(opts: SessionOptions): Sessions;
