/** Shared test set-up: a fresh database, the app listening on the issuer's port, and helpers to sign people up. */
import type { Server } from 'node:http';
import request from 'supertest';
import { sql } from 'drizzle-orm';
import { createApp } from '../src/app.js';
import { db, migrate } from '../src/db/index.js';
import { outbox } from '../src/lib/mail.js';

export const BASE = 'http://127.0.0.1:41999';
let server: Server | undefined;

export async function start() {
  await migrate();
  await db.execute(sql`truncate companies, users, memberships, invites, email_tokens, sessions, oidc_payloads, grant_companies, company_products, audit_log cascade`);
  outbox.length = 0;
  if (!server) {
    const { app } = await createApp();
    await new Promise<void>((ok) => { server = app.listen(41999, '127.0.0.1', ok); });
  }
}

export async function stop() {
  await new Promise<void>((ok) => (server ? server.close(() => ok()) : ok()));
  server = undefined;
}

/** A browser: keeps cookies and sends the CSRF header on writes. */
export function browser() {
  const agent = request.agent(BASE);
  const send = (method: 'post' | 'patch' | 'delete', url: string, body?: object) => agent[method](url).set('X-Requested-With', 'fetch').send(body ?? {});
  return { agent, get: (url: string) => agent.get(url), post: (u: string, b?: object) => send('post', u, b), patch: (u: string, b?: object) => send('patch', u, b), del: (u: string) => send('delete', u) };
}
export type Browser = ReturnType<typeof browser>;

export const lastMail = (to?: string) => [...outbox].reverse().find((m) => !to || m.to === to);
export const linkToken = (text: string, path: string) => new RegExp(`${path}/([A-Za-z0-9_-]+)`).exec(text)?.[1] ?? '';

let n = 0;
/** Signs up a company and confirms the owner's email; returns the signed-in browser. */
export async function owner(opts: { company?: string; email?: string; name?: string } = {}) {
  n += 1;
  const email = opts.email ?? `owner${n}@example.com`;
  const b = browser();
  await b.post('/api/auth/signup', { companyName: opts.company ?? `Company ${n}`, country: 'IN', name: opts.name ?? `Owner ${n}`, email, password: 'correct horse 42' }).expect(201);
  await b.post('/api/auth/verify', { token: linkToken(lastMail(email)!.text, '/verify') }).expect(200);
  const me = (await b.get('/api/me').expect(200)).body;
  return { b, email, me, companyId: me.companies[0].id as string };
}
