/**
 * The "Sign in with Integrata" routes every product mounts (at /api/auth/integrata):
 *   GET /info      → { enabled } for the login page button
 *   GET /start     → to the account service (?next=<page in the app>, ?switch=1 to choose the company again)
 *   GET /link      → an administrator links the workspace to their Integrata company
 *   GET /callback  → the account service's answer: link, or sign the person in (the product makes its own session)
 * Refusals go back to the login page (or the admin page when linking) as ?integrataError=<plain English>.
 */
import { Router, type Request, type RequestHandler, type Response } from 'express';
import { PENDING_COOKIE, type IntegrataIdentity, type IntegrataSignIn } from './integrataSignIn.js';
import { logger as defaultLogger, type Logger } from './logger.js';

const LINK = 'link:';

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

export function integrataRoutes(o: IntegrataRoutesOptions) {
  const r = Router();
  const log = o.logger ?? defaultLogger;
  const path = o.mountPath ?? '/api/auth/integrata';
  const cookieOpts = { httpOnly: true, secure: o.secureCookies, sameSite: 'lax' as const, path, maxAge: 10 * 60_000 };
  const limit: RequestHandler = o.limiter ?? ((_q, _s, next) => next());
  const go = (res: Response, to: string) => res.redirect(303, `${o.appBaseUrl}${to}`);
  const fail = (res: Response, message: string, to: string) => go(res, `${to}${to.includes('?') ? '&' : '?'}${new URLSearchParams({ integrataError: message })}`);
  const plain = (err: unknown) => {
    const status = (err as { status?: number })?.status ?? 0;
    return status >= 400 && status < 500 && (err as Error).message ? (err as Error).message : 'Integrata sign-in failed. Please try again.';
  };
  const off = 'Sign in with Integrata is not set up here.';

  r.get('/info', (_req, res) => { res.json({ enabled: !!o.client() }); });

  r.get('/start', limit, async (req, res) => {
    const c = o.client();
    if (!c) return fail(res, off, o.loginPath);
    try {
      const { url, pending } = await c.start({ next: o.safeNext(req.query.next), switchCompany: req.query.switch === '1' });
      res.cookie(PENDING_COOKIE, pending, cookieOpts);
      res.redirect(303, url);
    } catch (err) {
      log.warn({ err }, 'integrata start failed');
      fail(res, 'Integrata sign-in is not reachable right now. Please try again, or sign in with your password.', o.loginPath);
    }
  });

  r.get('/link', async (req, res, next) => {
    const c = o.client();
    if (!c) return fail(res, off, o.adminPath);
    try {
      const requester = await o.linkRequester(req);
      const { url, pending } = await c.start({ next: `${LINK}${requester}`, switchCompany: true });
      res.cookie(PENDING_COOKIE, pending, cookieOpts);
      res.redirect(303, url);
    } catch (err) { next(err); }
  });

  r.get('/callback', limit, async (req, res) => {
    const c = o.client();
    const pending = req.cookies?.[PENDING_COOKIE] as string | undefined;
    res.clearCookie(PENDING_COOKIE, { path });
    if (!c) return fail(res, off, o.loginPath);
    let linking = false;
    try {
      const who = await c.finish(new URL(req.originalUrl, o.appBaseUrl), pending);
      // `next` is sealed by start(), so a "link:" value can only come from /link.
      if (who.next?.startsWith(LINK)) {
        linking = true;
        await o.link(req, who.next.slice(LINK.length), who);
        return go(res, `${o.adminPath}${o.adminPath.includes('?') ? '&' : '?'}integrata=linked`);
      }
      const to = await o.signIn(req, res, who);
      go(res, to || o.safeNext(who.next) || o.defaultNext);
    } catch (err) {
      log.warn({ err: (err as Error)?.message }, 'integrata callback failed');
      fail(res, plain(err), linking ? o.adminPath : o.loginPath);
    }
  });

  return r;
}
