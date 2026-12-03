/**
 * Product sign-in end to end, with the server kit's integrataSignIn() as the product (VendorGate and Quayly clients).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { integrataSignIn } from '@integrata/server-kit';
import { BASE, browser, lastMail, linkToken, owner, start, stop, type Browser } from './helpers.js';

beforeAll(start);
afterAll(stop);

const product = (id: 'vendorgate' | 'quayly') => integrataSignIn({
  issuer: BASE, clientId: id, clientSecret: id === 'vendorgate' ? 'vg-secret-0123456789abcdef' : 'qy-secret-0123456789abcdef',
  redirectUri: id === 'vendorgate' ? 'http://vg.test/api/auth/integrata/callback' : 'http://qy.test/api/auth/integrata/callback',
  postLogoutRedirectUri: id === 'vendorgate' ? 'http://vg.test/staff/login' : undefined, allowInsecure: true,
});
const vg = product('vendorgate');
const qy = product('quayly');

const local = (u: string) => { const x = new URL(u, BASE); return x.origin === BASE ? x.pathname + x.search : undefined; };

/** Follows the account service's redirects until it either asks the person something (/interaction/…) or returns to the product. */
async function follow(b: Browser, url: string): Promise<{ interaction?: string; back?: string }> {
  let next = url;
  for (let i = 0; i < 10; i++) {
    const path = local(next);
    if (!path) return { back: next };
    const m = /^\/interaction\/([^/?]+)$/.exec(path);
    if (m) return { interaction: m[1] };
    const r = await b.agent.get(path).redirects(0);
    if (!r.headers.location) throw new Error(`stopped at ${path} with ${r.status}: ${r.text.slice(0, 300)}`);
    next = r.headers.location;
  }
  throw new Error('too many redirects');
}

async function signIn(b: Browser, email: string) {
  const r = await b.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200);
  expect(r.body.step).toBe('done');
}

describe('Sign in with Integrata', () => {
  it('publishes discovery with the code flow and PKCE', async () => {
    const d = (await browser().get('/.well-known/openid-configuration').expect(200)).body;
    expect(d.issuer).toBe(BASE);
    expect(d.response_types_supported).toEqual(['code']);
    expect(d.code_challenge_methods_supported).toContain('S256');
    expect(d.scopes_supported).toEqual(expect.arrayContaining(['openid', 'email', 'profile', 'org']));
  });

  it('signs in to VendorGate with the one company, then to Quayly without a password', async () => {
    const { email, me, companyId } = await owner({ company: 'Acme Exports' });
    const b = browser();
    const start1 = await vg.start({ next: '/staff/vendors' });
    const step = await follow(b, start1.url);
    expect(step.interaction).toBeTruthy();
    const details = (await b.get(`/interaction/${step.interaction}/details`).expect(200)).body;
    expect(details).toMatchObject({ prompt: 'login', client: { id: 'vendorgate', name: 'VendorGate' }, user: null });

    await signIn(b, email);
    const done = (await b.post(`/interaction/${step.interaction}/login`).expect(200)).body;
    const back = await follow(b, done.redirect);
    expect(back.back).toMatch(/^http:\/\/vg\.test\/api\/auth\/integrata\/callback\?code=/);
    const who = await vg.finish(new URL(back.back!), start1.pending);
    expect(who).toMatchObject({ sub: me.id, email, emailVerified: true, name: me.name, org: { id: companyId, name: 'Acme Exports', role: 'OWNER' }, next: '/staff/vendors' });
    expect(who.amr).toEqual(['pwd']);

    // The same browser signs in to Quayly with no questions (single sign-on).
    const start2 = await qy.start();
    const back2 = await follow(b, start2.url);
    expect(back2.back).toMatch(/^http:\/\/qy\.test\//);
    expect((await qy.finish(new URL(back2.back!), start2.pending)).org?.id).toBe(companyId);

    // The company now shows both products.
    const view = (await b.get(`/api/companies/${companyId}`).expect(200)).body;
    expect(view.products.map((p: { name: string }) => p.name).sort()).toEqual(['Quayly', 'VendorGate']);
  });

  it('asks which company when the person is in several, and again on "switch company"', async () => {
    const a = await owner({ company: 'Group India' });
    const other = await owner({ company: 'Group Gulf' });
    await other.b.post(`/api/companies/${other.companyId}/invites`, { email: a.email, role: 'MEMBER' }).expect(201);
    await a.b.post(`/api/auth/invite/${linkToken(lastMail(a.email)!.text, '/invite')}/accept`, {}).expect(200);

    const s = await vg.start();
    let step = await follow(a.b, s.url);
    // Already signed in on the account site: the login step finishes at once, then the company question.
    const login = (await a.b.post(`/interaction/${step.interaction}/login`).expect(200)).body;
    step = await follow(a.b, login.redirect);
    const d = (await a.b.get(`/interaction/${step.interaction}/details`).expect(200)).body;
    expect(d.prompt).toBe('consent');
    expect(d.companies.map((c: { name: string }) => c.name)).toEqual(['Group Gulf', 'Group India']);
    // A company the person is not in is refused.
    const stranger = await owner();
    await a.b.post(`/interaction/${step.interaction}/company`, { companyId: stranger.companyId }).expect(404);
    const chosen = (await a.b.post(`/interaction/${step.interaction}/company`, { companyId: other.companyId }).expect(200)).body;
    const back = await follow(a.b, chosen.redirect);
    expect((await vg.finish(new URL(back.back!), s.pending)).org).toMatchObject({ id: other.companyId, name: 'Group Gulf', role: 'MEMBER' });

    // Next time the same company is used without asking…
    const s2 = await vg.start();
    expect((await vg.finish(new URL((await follow(a.b, s2.url)).back!), s2.pending)).org?.id).toBe(other.companyId);
    // …until the product offers "Switch company".
    const s3 = await vg.start({ switchCompany: true });
    const ask = await follow(a.b, s3.url);
    expect((await a.b.get(`/interaction/${ask.interaction}/details`).expect(200)).body.prompt).toBe('consent');
    const back3 = await follow(a.b, (await a.b.post(`/interaction/${ask.interaction}/company`, { companyId: a.companyId }).expect(200)).body.redirect);
    expect((await vg.finish(new URL(back3.back!), s3.pending)).org).toMatchObject({ id: a.companyId, role: 'OWNER' });

    // Removed from the company: the product sign-in asks for the company again.
    await other.b.del(`/api/companies/${other.companyId}/members/${a.me.id}`).expect(200);
    await vg.start({ switchCompany: true }).then(async (x) => {
      const q = await follow(a.b, x.url);
      const det = (await a.b.get(`/interaction/${q.interaction}/details`).expect(200)).body;
      expect(det.companies.map((c: { name: string }) => c.name)).toEqual(['Group India']);
    });
  });

  it('asks for two-step at sign-in and reports it in amr', async () => {
    const { b: ob, email } = await owner();
    const { generateSync } = await import('otplib');
    const setup = (await ob.post('/api/me/mfa/setup').expect(200)).body;
    await ob.post('/api/me/mfa/enable', { code: generateSync({ secret: setup.secret }) }).expect(200);
    const b = browser();
    const s = await vg.start();
    const step = await follow(b, s.url);
    await b.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200);
    expect((await b.post(`/interaction/${step.interaction}/login`).expect(401)).body.code).toBe('SIGNED_OUT');
    await b.post('/api/auth/mfa', { code: generateSync({ secret: setup.secret }) }).expect(200);
    const back = await follow(b, (await b.post(`/interaction/${step.interaction}/login`).expect(200)).body.redirect);
    expect((await vg.finish(new URL(back.back!), s.pending)).amr).toEqual(['pwd', 'otp']);
  });

  it('needs a confirmed email address before signing in to a product', async () => {
    const b = browser();
    await b.post('/api/auth/signup', { companyName: 'Unverified Ltd', name: 'U', email: 'u@unverified.example', password: 'correct horse 42' }).expect(201);
    const s = await vg.start();
    const step = await follow(b, s.url);
    expect((await b.post(`/interaction/${step.interaction}/login`).expect(403)).body.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('signing out of the account site means the next product sign-in asks again; product sign-out ends the account session', async () => {
    const { b, email } = await owner();
    const s = await vg.start();
    const step = await follow(b, s.url);
    const back = await follow(b, (await b.post(`/interaction/${step.interaction}/login`).expect(200)).body.redirect);
    const who = await vg.finish(new URL(back.back!), s.pending);

    await b.post('/api/auth/logout').expect(200);
    const again = await follow(b, (await vg.start()).url);
    expect(again.interaction).toBeTruthy();
    expect((await b.get(`/interaction/${again.interaction}/details`).expect(200)).body).toMatchObject({ prompt: 'login', user: null });

    // Sign in again, then sign out from the product (RP-initiated logout).
    await signIn(b, email);
    const out = await vg.logoutUrl({ idToken: who.idToken });
    const page = await b.agent.get(local(out)!).redirects(0);
    expect(page.status).toBe(200);
    expect(page.text).toContain('/signout.js');
    const xsrf = /name="xsrf" value="([^"]+)"/.exec(page.text)![1];
    const confirm = await b.agent.post('/oidc/session/end/confirm').type('form').send({ xsrf, logout: 'yes' }).redirects(0);
    expect(confirm.headers.location).toBe('http://vg.test/staff/login');
    await b.get('/api/me').expect(401);
  });

  it('refuses unknown products, wrong redirect addresses and requests without PKCE', async () => {
    const b = browser();
    const bad = await b.agent.get('/oidc/auth?client_id=nobody&response_type=code&scope=openid&redirect_uri=http://evil.test/cb').redirects(0);
    expect(bad.status).toBe(400);
    expect(bad.text).toContain('Sign-in could not continue');
    const wrong = await b.agent.get('/oidc/auth?client_id=vendorgate&response_type=code&scope=openid&redirect_uri=http://evil.test/cb').redirects(0);
    expect(wrong.status).toBe(400);
    const noPkce = await b.agent.get('/oidc/auth?client_id=vendorgate&response_type=code&scope=openid&redirect_uri=http://vg.test/api/auth/integrata/callback&state=x').redirects(0);
    expect(noPkce.headers.location).toMatch(/error=invalid_request/);
  });

  it('a tampered or foreign pending value is refused by the kit', async () => {
    await expect(vg.finish(new URL('http://vg.test/api/auth/integrata/callback?code=x&state=y'), 'garbage')).rejects.toMatchObject({ code: 'SIGN_IN_EXPIRED', status: 401 });
    const s = await qy.start();
    await expect(vg.finish(new URL('http://vg.test/api/auth/integrata/callback?code=x&state=y'), s.pending)).rejects.toMatchObject({ code: 'SIGN_IN_EXPIRED' });
  });
});
