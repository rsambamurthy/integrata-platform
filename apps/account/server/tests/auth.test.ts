import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateSync } from 'otplib';
import { browser, lastMail, linkToken, owner, start, stop } from './helpers.js';

beforeAll(start);
afterAll(stop);

const totp = (secret: string) => generateSync({ secret });

describe('sign-up and sign-in', () => {
  it('signs up a company with its owner, who confirms the email address', async () => {
    const b = browser();
    const r = await b.post('/api/auth/signup', { companyName: 'Acme Traders', country: 'in', name: 'Asha', email: 'Asha@Acme.example', password: 'correct horse 42' }).expect(201);
    expect(r.body.verify).toBe(true);
    let me = (await b.get('/api/me').expect(200)).body;
    expect(me).toMatchObject({ email: 'asha@acme.example', verified: false, companies: [{ name: 'Acme Traders', country: 'IN', role: 'OWNER' }] });
    const mail = lastMail('asha@acme.example')!;
    expect(mail.subject).toMatch(/Confirm your email/);
    await b.post('/api/auth/verify', { token: linkToken(mail.text, '/verify') }).expect(200);
    await b.post('/api/auth/verify', { token: linkToken(mail.text, '/verify') }).expect(400); // used once
    me = (await b.get('/api/me').expect(200)).body;
    expect(me.verified).toBe(true);
  });

  it('refuses a second account for the same address and weak passwords', async () => {
    const b = browser();
    const dup = await b.post('/api/auth/signup', { companyName: 'Other', name: 'X', email: 'asha@acme.example', password: 'correct horse 42' }).expect(409);
    expect(dup.body.code).toBe('EMAIL_TAKEN');
    const weak = await b.post('/api/auth/signup', { companyName: 'Other', name: 'X', email: 'new@acme.example', password: 'short1' }).expect(400);
    expect(weak.body.code).toBe('WEAK_PASSWORD');
  });

  it('needs the CSRF header on writes', async () => {
    await browser().agent.post('/api/auth/login').send({ email: 'a@b.example', password: 'x' }).expect(403);
  });

  it('signs in and out; wrong passwords give the same answer as unknown addresses', async () => {
    const { email } = await owner();
    const b = browser();
    const bad = await b.post('/api/auth/login', { email, password: 'wrong password 1' }).expect(401);
    const unknown = await b.post('/api/auth/login', { email: 'nobody@example.com', password: 'wrong password 1' }).expect(401);
    expect(bad.body.error).toBe(unknown.body.error);
    expect((await b.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200)).body.step).toBe('done');
    await b.get('/api/me').expect(200);
    await b.post('/api/auth/logout').expect(200);
    await b.get('/api/me').expect(401);
  });

  it('locks the account for 15 minutes after ten wrong passwords', async () => {
    const { email } = await owner();
    const b = browser();
    for (let i = 0; i < 10; i++) await b.post('/api/auth/login', { email, password: `wrong password ${i}` });
    const r = await b.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(429);
    expect(r.body.code).toBe('LOCKED');
  });

  it('resets a forgotten password by email, which signs out every session', async () => {
    const { email, b: old } = await owner();
    const b = browser();
    await b.post('/api/auth/forgot', { email }).expect(200);
    await b.post('/api/auth/forgot', { email: 'nobody@example.com' }).expect(200);
    const token = linkToken(lastMail(email)!.text, '/reset');
    expect((await b.post('/api/auth/reset', { token, password: 'battery staple 77' }).expect(200)).body.step).toBe('done');
    await b.get('/api/me').expect(200);
    await old.get('/api/me').expect(401);
    await browser().post('/api/auth/login', { email, password: 'battery staple 77' }).expect(200);
    await b.post('/api/auth/reset', { token, password: 'battery staple 78' }).expect(400);
  });
});

describe('two-step sign-in', () => {
  it('sets up an authenticator, then asks for a code at sign-in; recovery codes work once', async () => {
    const { b, email } = await owner();
    const setup = (await b.post('/api/me/mfa/setup').expect(200)).body;
    expect(setup.qr).toMatch(/^data:image\/png/);
    await b.post('/api/me/mfa/enable', { code: '000000' }).expect(400);
    const codes: string[] = (await b.post('/api/me/mfa/enable', { code: totp(setup.secret) }).expect(200)).body.codes;
    expect(codes).toHaveLength(10);

    const c = browser();
    expect((await c.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200)).body.step).toBe('mfa');
    await c.get('/api/me').expect(401);
    await c.post('/api/auth/mfa', { code: '123456' }).expect(400);
    await c.post('/api/auth/mfa', { code: totp(setup.secret) }).expect(200);
    await c.get('/api/me').expect(200);

    const d = browser();
    await d.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200);
    await d.post('/api/auth/mfa', { code: codes[0] }).expect(200);
    const e = browser();
    await e.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200);
    await e.post('/api/auth/mfa', { code: codes[0] }).expect(400);
    expect((await d.get('/api/me').expect(200)).body.mfa.recoveryLeft).toBe(9);
  });

  it('when the company requires two-step, people set it up while signing in and cannot turn it off', async () => {
    const { b, email, companyId } = await owner();
    await b.patch(`/api/companies/${companyId}`, { requireMfa: true }).expect(200);
    const c = browser();
    expect((await c.post('/api/auth/login', { email, password: 'correct horse 42' }).expect(200)).body.step).toBe('mfa-setup');
    await c.get('/api/me').expect(401);
    const setup = (await c.post('/api/auth/mfa/setup').expect(200)).body;
    await c.post('/api/auth/mfa/enable', { code: totp(setup.secret) }).expect(200);
    const me = (await c.get('/api/me').expect(200)).body;
    expect(me.mfa).toMatchObject({ enabled: true, required: true });
    const off = await c.post('/api/me/mfa/disable', { password: 'correct horse 42', code: totp(setup.secret) }).expect(400);
    expect(off.body.code).toBe('MFA_REQUIRED');
  });
});

describe('companies and people', () => {
  it('invites a new person, who sets a password from the link and joins', async () => {
    const { b, companyId } = await owner({ company: 'Globex' });
    await b.post(`/api/companies/${companyId}/invites`, { email: 'Ravi@globex.example', role: 'MEMBER' }).expect(201);
    const token = linkToken(lastMail('ravi@globex.example')!.text, '/invite');
    const c = browser();
    expect((await c.get(`/api/auth/invite/${token}`).expect(200)).body).toMatchObject({ company: 'Globex', email: 'ravi@globex.example', hasAccount: false });
    await c.post(`/api/auth/invite/${token}/accept`, { name: 'Ravi', password: 'correct horse 42' }).expect(200);
    const me = (await c.get('/api/me').expect(200)).body;
    expect(me).toMatchObject({ verified: true, companies: [{ name: 'Globex', role: 'MEMBER' }] });
    await c.post(`/api/auth/invite/${token}/accept`, {}).expect(400); // used
    const list = (await b.get(`/api/companies/${companyId}/members`).expect(200)).body;
    expect(list.people.map((p: { email: string }) => p.email)).toContain('ravi@globex.example');
    // Members can't invite or change roles.
    await c.post(`/api/companies/${companyId}/invites`, { email: 'x@globex.example', role: 'MEMBER' }).expect(403);
  });

  it('an existing account joins a second company from the invitation (same person, several companies)', async () => {
    const a = await owner({ company: 'Initech India' });
    const other = await owner({ company: 'Initech Gulf' });
    await other.b.post(`/api/companies/${other.companyId}/invites`, { email: a.email, role: 'ADMIN' }).expect(201);
    const token = linkToken(lastMail(a.email)!.text, '/invite');
    expect((await browser().post(`/api/auth/invite/${token}/accept`, {}).expect(401)).body.code).toBe('SIGNED_OUT');
    expect((await other.b.post(`/api/auth/invite/${token}/accept`, {}).expect(403)).body.code).toBe('WRONG_ACCOUNT');
    await a.b.post(`/api/auth/invite/${token}/accept`, {}).expect(200);
    const me = (await a.b.get('/api/me').expect(200)).body;
    expect(me.companies.map((c: { name: string; role: string }) => `${c.name}:${c.role}`)).toEqual(['Initech Gulf:ADMIN', 'Initech India:OWNER']);
  });

  it('keeps at least one owner, and hides companies people are not in', async () => {
    const { b, me, companyId } = await owner();
    expect((await b.patch(`/api/companies/${companyId}/members/${me.id}`, { role: 'ADMIN' }).expect(400)).body.code).toBe('LAST_OWNER');
    expect((await b.del(`/api/companies/${companyId}/members/${me.id}`).expect(400)).body.code).toBe('LAST_OWNER');
    const stranger = await owner();
    await stranger.b.get(`/api/companies/${companyId}`).expect(404);
    await stranger.b.get(`/api/companies/${companyId}/members`).expect(404);
  });

  it('writes the audit log', async () => {
    const { db, schema } = await import('../src/db/index.js');
    const rows = await db.select().from(schema.auditLog);
    const actions = new Set(rows.map((r) => r.action));
    for (const a of ['COMPANY_CREATED', 'EMAIL_VERIFIED', 'SIGNED_IN', 'MFA_ENABLED', 'MEMBER_INVITED', 'MEMBER_JOINED', 'PASSWORD_RESET', 'ACCOUNT_LOCKED']) expect(actions).toContain(a);
  });
});
