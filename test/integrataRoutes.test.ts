import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { HttpError, IntegrataSignInError, integrataRoutes, type IntegrataIdentity, type IntegrataSignIn } from '../src/index.js';

const who = (next?: string): IntegrataIdentity & { next?: string } => ({ sub: 's', email: 'a@x.test', emailVerified: true, name: 'A', org: { id: 'o', name: 'Acme', role: 'OWNER' }, amr: ['pwd'], idToken: 't', next });
const fake = (): IntegrataSignIn => ({
  async start(o = {}) { return { url: `https://account.test/oidc/auth${o.switchCompany ? '?prompt=consent' : ''}`, pending: `sealed|${o.next ?? ''}` }; },
  async finish(url, pending) {
    if (!pending?.startsWith('sealed|')) throw new IntegrataSignInError('Your sign-in took too long', 'SIGN_IN_EXPIRED');
    if (url.searchParams.get('code') === 'bad') throw new Error('boom: internal detail');
    return who(pending.slice(7) || undefined);
  },
  async logoutUrl() { return 'https://account.test/oidc/session/end'; },
});

function product(opts: { on?: boolean; signIn?: (who: IntegrataIdentity) => Promise<string | void> } = {}) {
  const linked: string[] = [];
  const app = express();
  app.use((req, _res, next) => { // cookie-parser stand-in
    req.cookies = Object.fromEntries((req.headers.cookie ?? '').split(';').filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1))]; }));
    next();
  });
  app.use('/api/auth/integrata', integrataRoutes({
    client: () => (opts.on === false ? undefined : fake()), appBaseUrl: 'https://app.test', secureCookies: false,
    loginPath: '/login', adminPath: '/admin/sign-in', defaultNext: '/staff',
    safeNext: (n) => (typeof n === 'string' && /^\/staff(\/|$)/.test(n) ? n : undefined),
    linkRequester: (req) => { if (req.headers['x-admin'] !== 'yes') throw new HttpError(403, 'Administrators only'); return 'w1:u1'; },
    link: async (_req, requester, w) => { linked.push(`${requester}->${w.org!.id}`); },
    signIn: async (_req, res, w) => { if (opts.signIn) return opts.signIn(w); res.cookie('session', 'yes'); },
  }));
  app.use((err: HttpError, _req: express.Request, res: express.Response, _next: express.NextFunction) => { res.status(err.status ?? 500).json({ error: err.message }); });
  return { app, linked };
}
const err = (loc: string) => new URL(loc).searchParams.get('integrataError');

describe('integrataRoutes', () => {
  it('starts, keeps a sealed pending cookie scoped to the routes, and signs in at the callback', async () => {
    const { app } = product();
    const a = request.agent(app);
    const s = await a.get('/api/auth/integrata/start?next=/staff/orders').expect(303);
    expect(s.headers.location).toBe('https://account.test/oidc/auth');
    expect(String(s.headers['set-cookie'])).toMatch(/ig_signin=.*Path=\/api\/auth\/integrata; .*HttpOnly/);
    const c = await a.get('/api/auth/integrata/callback?code=x&state=y').expect(303);
    expect(c.headers.location).toBe('https://app.test/staff/orders');
    expect(String(c.headers['set-cookie'])).toContain('session=yes');
  });

  it('never lands outside the app', async () => {
    const a = request.agent(product().app);
    await a.get('/api/auth/integrata/start?next=https://evil.test/').expect(303);
    expect((await a.get('/api/auth/integrata/callback?code=x').expect(303)).headers.location).toBe('https://app.test/staff');
  });

  it('refusals go back to the login page in plain English; internal errors stay generic', async () => {
    const { app } = product({ signIn: async () => { throw new IntegrataSignInError('Acme isn’t linked yet', 'NOT_LINKED', 403); } });
    const a = request.agent(app);
    await a.get('/api/auth/integrata/start');
    const r = await a.get('/api/auth/integrata/callback?code=x').expect(303);
    expect(r.headers.location).toMatch(/^https:\/\/app\.test\/login\?integrataError=/);
    expect(err(r.headers.location)).toBe('Acme isn’t linked yet');
    await a.get('/api/auth/integrata/start');
    expect(err((await a.get('/api/auth/integrata/callback?code=bad')).headers.location)).toBe('Integrata sign-in failed. Please try again.');
    // No pending cookie (another browser, or expired).
    expect(err((await request(app).get('/api/auth/integrata/callback?code=x')).headers.location)).toMatch(/took too long/);
  });

  it('links only for an administrator, asks for the company again, and returns to the admin page', async () => {
    const { app, linked } = product();
    await request(app).get('/api/auth/integrata/link').expect(403);
    const a = request.agent(app);
    const s = await a.get('/api/auth/integrata/link').set('x-admin', 'yes').expect(303);
    expect(s.headers.location).toContain('prompt=consent');
    const c = await a.get('/api/auth/integrata/callback?code=x').expect(303);
    expect(c.headers.location).toBe('https://app.test/admin/sign-in?integrata=linked');
    expect(linked).toEqual(['w1:u1->o']);
  });

  it('off: no button, and the routes say so', async () => {
    const { app } = product({ on: false });
    expect((await request(app).get('/api/auth/integrata/info')).body).toEqual({ enabled: false });
    expect(err((await request(app).get('/api/auth/integrata/start')).headers.location)).toMatch(/not set up here/);
  });
});
