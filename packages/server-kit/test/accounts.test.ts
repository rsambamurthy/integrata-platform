import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import pg from 'pg';
import {
  createSessions, createAudit, createMailer, runKitMigrations, hashPassword, checkPassword, passwordProblem, assertStrongPassword,
  readCookie, errorHandler, ah, type Sessions,
} from '../src/index.js';

const DB = process.env.KIT_TEST_DATABASE_URL ?? 'postgresql://vendor:vendor@localhost:5433/kit_test';
async function reachable() { const c = new pg.Client({ connectionString: DB }); try { await c.connect(); await c.end(); return true; } catch { return false; } }

describe('passwords', () => {
  it('hashes with bcrypt and checks', async () => {
    const h = await hashPassword('correct horse 42');
    expect(h).toMatch(/^\$2[aby]\$12\$/);
    expect(await checkPassword('correct horse 42', h)).toBe(true);
    expect(await checkPassword('wrong', h)).toBe(false);
    expect(await checkPassword('anything', null)).toBe(false);
  });
  it('one strength rule, in plain English', () => {
    expect(passwordProblem('short1')).toBe('Use at least 10 characters for your password.');
    expect(passwordProblem('onlyletterss')).toMatch(/letters and numbers/);
    expect(passwordProblem('abcdefgh12')).toBeNull();
    expect(passwordProblem('சென்னை2026ab')).toBeNull();
    expect(passwordProblem('a long passphrase with no digits')).toBeNull();
    expect(passwordProblem('x'.repeat(201))).toBe('Your password is too long.');
    expect(() => assertStrongPassword('short')).toThrow(expect.objectContaining({ status: 400, code: 'WEAK_PASSWORD' }));
  });
});

describe('mailer', () => {
  it('keeps an outbox outside production and refuses header injection', async () => {
    const m = createMailer({ from: 'Integrata <no-reply@integratatech.ai>', production: false, quiet: true });
    await m.send({ to: 'priya@example.com', subject: 'Welcome', text: 'Hello' });
    await m.send({ to: 'arun@example.com', subject: 'Invite', text: 'Join' });
    expect(m.lastTo('PRIYA@example.com')?.subject).toBe('Welcome');
    expect(m.outbox).toHaveLength(2);
    await expect(m.send({ to: 'a@example.com\r\nBcc: x@evil.test', subject: 's', text: 't' })).rejects.toThrow(/line breaks/);
    const prod = createMailer({ from: 'x@y.z', production: true, quiet: true });
    await prod.send({ to: 'a@example.com', subject: 's', text: 't' });
    expect(prod.outbox).toHaveLength(0);
  });
});

describe('cookies', () => {
  it('reads one cookie and ignores broken encoding', () => {
    const req = { headers: { cookie: 'a=1; dm_session=abc%2Fdef; b=%E0%A4' } } as any;
    expect(readCookie(req, 'dm_session')).toBe('abc/def');
    expect(readCookie(req, 'b')).toBeUndefined();
    expect(readCookie(req, 'missing')).toBeUndefined();
  });
});

describe('sessions and audit log (Postgres)', async () => {
  const ok = await reachable();
  let pool: pg.Pool;
  let sessions: Sessions;
  beforeAll(async () => {
    if (!ok) return;
    const admin = new pg.Client({ connectionString: DB });
    await admin.connect();
    await admin.query('DROP SCHEMA IF EXISTS kit_acc CASCADE; CREATE SCHEMA kit_acc');
    await admin.end();
    pool = new pg.Pool({ connectionString: DB, options: '-c search_path=kit_acc' });
    const c = await pool.connect();
    try {
      await c.query('SET search_path TO kit_acc');
      expect(await runKitMigrations(c)).toEqual(['001']);
      expect(await runKitMigrations(c)).toEqual([]);
      const { rows } = await c.query("SELECT to_regclass('kit_acc.schema_migrations') AS t");
      expect(rows[0].t).toBeNull(); // the kit records its own files apart from the product's
    } finally { c.release(); }
    sessions = createSessions({ db: pool, cookieName: 'dm_session', secure: false, idleMs: 60 * 60_000 });
  });
  afterAll(async () => { if (ok) { await pool.query('DROP SCHEMA IF EXISTS kit_acc CASCADE'); await pool.end(); } });

  const app = () => {
    const a = express();
    a.post('/sign-in/:user', ah(async (req, res) => { const s = await sessions.start(req, res, { userId: req.params.user, tenantId: 't1', mfaDone: req.query.mfa === '1', amr: ['pwd'] }); res.json({ id: s.id }); }));
    a.post('/two-step', sessions.require({ allowPendingTwoStep: true }), ah(async (req, res) => { await sessions.finishTwoStep(req.signedIn!.id, ['pwd', 'otp']); res.json({ ok: true }); }));
    a.get('/me', sessions.require(), (req, res) => { res.json(req.signedIn); });
    a.get('/platform', sessions.require({ platform: true }), (_req, res) => { res.json({ ok: true }); });
    a.post('/sign-out', ah(async (req, res) => { await sessions.end(req, res); res.json({ ok: true }); }));
    a.use(errorHandler());
    return a;
  };
  const cookieOf = (res: request.Response) => String(res.headers['set-cookie']?.[0] ?? '').split(';')[0];

  it.runIf(ok)('signs in, waits for two-step, then lets the person in; the table never holds the token', async () => {
    const a = app();
    const signIn = await request(a).post('/sign-in/u1');
    const cookie = cookieOf(signIn);
    expect(cookie).toMatch(/^dm_session=/);
    expect(String(signIn.headers['set-cookie'])).toMatch(/HttpOnly/i);
    const token = decodeURIComponent(cookie.split('=')[1]);
    expect((await pool.query('SELECT count(*)::int AS n FROM kit_sessions WHERE id = $1', [token])).rows[0].n).toBe(0);

    const pending = await request(a).get('/me').set('Cookie', cookie);
    expect(pending.status).toBe(401);
    expect(pending.body.code).toBe('TWO_STEP_PENDING');
    expect((await request(a).post('/two-step').set('Cookie', cookie)).status).toBe(200);
    const me = await request(a).get('/me').set('Cookie', cookie);
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ userId: 'u1', tenantId: 't1', mfaDone: true, amr: ['pwd', 'otp'], platform: false });
    expect((await request(a).get('/platform').set('Cookie', cookie)).body.code).toBe('WRONG_SESSION');

    expect((await request(a).post('/sign-out').set('Cookie', cookie)).status).toBe(200);
    expect((await request(a).get('/me').set('Cookie', cookie)).body.code).toBe('SIGNED_OUT');
  });

  it.runIf(ok)('a new sign-in replaces the browser’s old session; sign-out everywhere keeps only the one asked for', async () => {
    const a = app();
    const first = cookieOf(await request(a).post('/sign-in/u2?mfa=1'));
    const second = cookieOf(await request(a).post('/sign-in/u2?mfa=1').set('Cookie', first));
    expect((await request(a).get('/me').set('Cookie', first)).status).toBe(401);
    const third = cookieOf(await request(a).post('/sign-in/u2?mfa=1'));
    expect(await sessions.listFor('u2')).toHaveLength(2);
    const keep = (await request(a).get('/me').set('Cookie', third)).body.id;
    expect(await sessions.endAllFor('u2', { except: keep })).toBe(1);
    expect((await request(a).get('/me').set('Cookie', second)).status).toBe(401);
    expect((await request(a).get('/me').set('Cookie', third)).status).toBe(200);
  });

  it.runIf(ok)('expired and idle sessions end, and purging removes them', async () => {
    const a = app();
    const cookie = cookieOf(await request(a).post('/sign-in/u3?mfa=1'));
    await pool.query("UPDATE kit_sessions SET last_seen_at = now() - interval '2 hours' WHERE user_id = 'u3'");
    expect((await request(a).get('/me').set('Cookie', cookie)).body.code).toBe('SIGNED_OUT');
    await request(a).post('/sign-in/u4?mfa=1');
    await pool.query("UPDATE kit_sessions SET expires_at = now() - interval '1 second' WHERE user_id = 'u4'");
    expect(await sessions.purgeExpired()).toBeGreaterThanOrEqual(1);
    expect((await pool.query("SELECT count(*)::int AS n FROM kit_sessions WHERE user_id = 'u4'")).rows[0].n).toBe(0);
  });

  it.runIf(ok)('the audit log is append-only, paged, filtered, and emptied only by retention', async () => {
    const audit = createAudit(pool);
    for (let i = 0; i < 3; i++) await audit.write({ tenantId: 't1', actor: { type: 'USER', id: 'u1', name: 'Priya R' }, action: 'DOCUMENT_ADDED', subject: { type: 'document', id: `doc_${i}` }, detail: { i } });
    await audit.write({ tenantId: 't2', actor: { type: 'KEY', id: 'k1', name: 'SmartAppt Gold (key) for Arun' }, action: 'DOCUMENT_OPENED', subject: { type: 'document', id: 'doc_x' } });
    await audit.write({ tenantId: null, actor: { type: 'PLATFORM', id: 'p1', name: 'Integrata staff' }, action: 'PLAN_CHANGED' });
    await expect(audit.write({ tenantId: 't1', actor: { type: 'SYSTEM' }, action: 'not snake' })).rejects.toThrow(/UPPER_SNAKE/);

    const t1 = await audit.list('t1', { pageSize: 2 });
    expect(t1.total).toBe(3);
    expect(t1.rows.map((r) => r.subject?.id)).toEqual(['doc_2', 'doc_1']);
    expect(t1.rows[0]).toMatchObject({ actor: { type: 'USER', name: 'Priya R' }, detail: { i: 2 } });
    expect((await audit.list('t1', { subject: { type: 'document', id: 'doc_0' } })).rows).toHaveLength(1);
    expect((await audit.list(null)).rows.map((r) => r.action)).toEqual(['PLAN_CHANGED']);
    expect((await audit.list('t2')).rows[0].actor.type).toBe('KEY');

    await expect(pool.query("UPDATE kit_audit_log SET action = 'X' WHERE tenant_id = 't1'")).rejects.toThrow(/append-only/);
    await expect(pool.query("DELETE FROM kit_audit_log WHERE tenant_id = 't1'")).rejects.toThrow(/append-only/);

    await pool.query("INSERT INTO kit_audit_log (tenant_id, at, actor_type, action) VALUES ('t1', now() - interval '9 years', 'SYSTEM', 'OLD_THING')");
    expect(await audit.purgeOlderThan('t1', new Date(Date.now() - 8 * 365 * 24 * 3600_000))).toBe(1);
    expect((await audit.list('t1')).total).toBe(3);
    expect((await audit.list('t2')).total).toBe(1);
  });
});
