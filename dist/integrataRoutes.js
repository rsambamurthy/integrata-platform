/**
 * The "Sign in with Integrata" routes every product mounts (at /api/auth/integrata):
 *   GET /info      → { enabled } for the login page button
 *   GET /start     → to the account service (?next=<page in the app>, ?switch=1 to choose the company again)
 *   GET /link      → an administrator links the workspace to their Integrata company
 *   GET /callback  → the account service's answer: link, or sign the person in (the product makes its own session)
 * Refusals go back to the login page (or the admin page when linking) as ?integrataError=<plain English>.
 */
import { Router } from 'express';
import { PENDING_COOKIE } from './integrataSignIn.js';
import { logger as defaultLogger } from './logger.js';
const LINK = 'link:';
export function integrataRoutes(o) {
    const r = Router();
    const log = o.logger ?? defaultLogger;
    const path = o.mountPath ?? '/api/auth/integrata';
    const cookieOpts = { httpOnly: true, secure: o.secureCookies, sameSite: 'lax', path, maxAge: 10 * 60_000 };
    const limit = o.limiter ?? ((_q, _s, next) => next());
    const go = (res, to) => res.redirect(303, `${o.appBaseUrl}${to}`);
    const fail = (res, message, to) => go(res, `${to}${to.includes('?') ? '&' : '?'}${new URLSearchParams({ integrataError: message })}`);
    const plain = (err) => {
        const status = err?.status ?? 0;
        return status >= 400 && status < 500 && err.message ? err.message : 'Integrata sign-in failed. Please try again.';
    };
    const off = 'Sign in with Integrata is not set up here.';
    r.get('/info', (_req, res) => { res.json({ enabled: !!o.client() }); });
    r.get('/start', limit, async (req, res) => {
        const c = o.client();
        if (!c)
            return fail(res, off, o.loginPath);
        try {
            const { url, pending } = await c.start({ next: o.safeNext(req.query.next), switchCompany: req.query.switch === '1' });
            res.cookie(PENDING_COOKIE, pending, cookieOpts);
            res.redirect(303, url);
        }
        catch (err) {
            log.warn({ err }, 'integrata start failed');
            fail(res, 'Integrata sign-in is not reachable right now. Please try again, or sign in with your password.', o.loginPath);
        }
    });
    r.get('/link', async (req, res, next) => {
        const c = o.client();
        if (!c)
            return fail(res, off, o.adminPath);
        try {
            const requester = await o.linkRequester(req);
            const { url, pending } = await c.start({ next: `${LINK}${requester}`, switchCompany: true });
            res.cookie(PENDING_COOKIE, pending, cookieOpts);
            res.redirect(303, url);
        }
        catch (err) {
            next(err);
        }
    });
    r.get('/callback', limit, async (req, res) => {
        const c = o.client();
        const pending = req.cookies?.[PENDING_COOKIE];
        res.clearCookie(PENDING_COOKIE, { path });
        if (!c)
            return fail(res, off, o.loginPath);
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
        }
        catch (err) {
            log.warn({ err: err?.message }, 'integrata callback failed');
            fail(res, plain(err), linking ? o.adminPath : o.loginPath);
        }
    });
    return r;
}
