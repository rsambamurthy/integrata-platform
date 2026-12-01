/**
 * The "Sign in with Integrata" routes every product mounts (at /api/auth/integrata):
 *   GET /info      → { enabled } for the login page button
 *   GET /start     → to the account service (?next=<page in the app>, ?switch=1 to choose the company again)
 *   GET /link      → an administrator links the workspace to their Integrata company
 *   GET /callback  → the account service's answer: link, or sign the person in (the product makes its own session)
 * Refusals go back to the login page (or the admin page when linking) as ?integrataError=<plain English>.
 */
import { type Request, type RequestHandler, type Response } from 'express';
import { type IntegrataIdentity, type IntegrataSignIn } from './integrataSignIn.js';
import { type Logger } from './logger.js';
export interface IntegrataRoutesOptions {
    /** The client, or undefined when sign-in with Integrata is off for this installation. */
    client: () => IntegrataSignIn | undefined;
    /** Public address of the product (no trailing slash). */
    appBaseUrl: string;
    /** Path the router is mounted at (the pending cookie is scoped to it). Default /api/auth/integrata. */
    mountPath?: string;
    secureCookies: boolean;
    /** Login page and Administration → Sign-in page of the product. */
    loginPath: string;
    adminPath: string;
    /** Where people may land after sign-in (only the product's own pages); undefined = not allowed. */
    safeNext: (next: unknown) => string | undefined;
    defaultNext: string;
    /** Rate limit for start and callback. */
    limiter?: RequestHandler;
    /**
     * For /link: the workspace and administrator asking, as one string the product can check again at the callback
     * (e.g. "<workspaceId>:<userId>"). Throw (401/403) when the requester may not link.
     */
    linkRequester: (req: Request) => Promise<string> | string;
    /** Links the workspace (the requester is checked again: still signed in, same person, still allowed). */
    link: (req: Request, requester: string, who: IntegrataIdentity) => Promise<void>;
    /** Signs the person in (usually matchIntegrataUser, then the product's own session). Returns where to go, if not `next`. */
    signIn: (req: Request, res: Response, who: IntegrataIdentity) => Promise<string | void>;
    logger?: Logger;
}
export declare function integrataRoutes(o: IntegrataRoutesOptions): import("express-serve-static-core").Router;
