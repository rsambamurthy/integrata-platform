import { describe, expect, it } from 'vitest';
import express from 'express';
import http from 'node:http';
import request from 'supertest';
import { z } from 'zod';
import { checkTarget, isPrivateIp, ApiError, bearerAuth, breakingChanges, envelope, hashKey, idempotency, ListQuery, memoryStore, money, newApiKey, openApi,
  postWebhook, retryDelay, verifyWebhook, webhookHeaders } from '../src/index.js';

const errors = (err: any, _req: any, res: any, _next: any) => res.status(err.status ?? 500).json({ error: err.message, code: err.code });

describe('API keys', () => {
  const k = newApiKey('qy');
  const app = express();
  app.use('/v1', bearerAuth({ prefix: 'qy', lookup: async (h) => (h === k.hash ? { tenant: 't1' } : null), attach: (req, p) => { (req as any).p = p; } }));
  app.get('/v1/me', (req, res) => res.json((req as any).p));
  app.use(errors);
  it('makes keys with the product prefix and keeps only the hash', () => {
    expect(k.key).toMatch(/^qy_[A-Za-z0-9_-]{40}$/);
    expect(k.hash).toBe(hashKey(k.key));
    expect(k.shown).toBe(k.key.slice(0, 10));
    expect(() => newApiKey('QUAYLY')).toThrow();
  });
  it('accepts a good key and refuses missing, unknown or other-product keys', async () => {
    expect((await request(app).get('/v1/me').set('Authorization', `Bearer ${k.key}`)).body).toEqual({ tenant: 't1' });
    expect((await request(app).get('/v1/me')).body.code).toBe('API_KEY_MISSING');
    expect((await request(app).get('/v1/me').set('Authorization', `Bearer ${newApiKey('qy').key}`)).body.code).toBe('API_KEY_INVALID');
    expect((await request(app).get('/v1/me').set('Authorization', `Bearer ${newApiKey('vg').key}`)).status).toBe(401);
  });
});

describe('events', () => {
  it('builds the envelope and refuses badly named events', () => {
    const e = envelope({ event: 'purchase_order.issued', product: 'vendorgate', tenant: 'acme', data: { poNumber: 'PO-1' }, occurredAt: new Date('2026-12-01T00:00:00Z') });
    expect(e).toMatchObject({ event: 'purchase_order.issued', product: 'vendorgate', tenant: 'acme', occurredAt: '2026-12-01T00:00:00.000Z', data: { poNumber: 'PO-1' } });
    expect(e.id).toMatch(/^evt_/);
    expect(() => envelope({ event: 'POIssued', product: 'x', tenant: 't', data: {} })).toThrow();
  });
  it('signs with X-Integrata-* (and legacy names), and the receiver checks signature and age', () => {
    const body = JSON.stringify({ a: 1 });
    const h = webhookHeaders({ secret: 's3cret', body, event: 'shipment.created', delivery: 'd1', product: 'vendorgate', legacy: 'VendorGate', timestamp: 1_800_000_000 });
    expect(h['X-Integrata-Signature']).toBe(h['X-VendorGate-Signature']);
    expect(h['X-VendorGate-Event']).toBe('shipment.created');
    const header = (n: string) => Object.entries(h).find(([k]) => k.toLowerCase() === n)?.[1];
    const now = 1_800_000_000_000;
    expect(verifyWebhook({ secret: 's3cret', body, header, now })).toMatchObject({ ok: true, event: 'shipment.created', delivery: 'd1' });
    expect(verifyWebhook({ secret: 'wrong', body, header, now })).toEqual({ ok: false, reason: 'BAD_SIGNATURE' });
    expect(verifyWebhook({ secret: 's3cret', body: body + ' ', header, now })).toEqual({ ok: false, reason: 'BAD_SIGNATURE' });
    expect(verifyWebhook({ secret: 's3cret', body, header, now: now + 600_000 })).toEqual({ ok: false, reason: 'STALE' });
    expect(verifyWebhook({ secret: 's3cret', body, header: () => undefined, now })).toEqual({ ok: false, reason: 'MISSING_HEADERS' });
  });
  it('delivers over http(s) only and reports what the receiver said', async () => {
    const srv = http.createServer((req, res) => { res.statusCode = req.url === '/ok' ? 200 : 500; res.end(req.url === '/ok' ? 'thanks' : 'boom'); }).listen(0);
    const base = `http://127.0.0.1:${(srv.address() as any).port}`;
    try {
      expect(await postWebhook(`${base}/ok`, '{}', {})).toMatchObject({ ok: true, status: 200, response: 'thanks' });
      expect(await postWebhook(`${base}/no`, '{}', {})).toMatchObject({ ok: false, status: 500, error: 'The receiver answered 500' });
      expect((await postWebhook('file:///etc/passwd', '{}', {})).error).toMatch(/http/);
      expect((await postWebhook(`${base}/ok`, '{}', {}, { requireHttps: true })).error).toBe('The address must use https://');
      expect((await postWebhook('https://127.0.0.1/x', '{}', {}, { allowPrivate: false })).error).toBe('The address points to a private network address');
      expect((await postWebhook('http://127.0.0.1:1/x', '{}', {})).ok).toBe(false);
    } finally { srv.close(); }
    expect(retryDelay(1)).toBe(60);
    expect(isPrivateIp('10.1.2.3')).toBe(true); expect(isPrivateIp('172.20.0.1')).toBe(true); expect(isPrivateIp('8.8.8.8')).toBe(false);
    expect(await checkTarget('https://[::1]/', { allowPrivate: false })).toBe('PRIVATE');
    expect(retryDelay(6)).toBeNull();
  });
});

describe('Idempotency-Key', () => {
  let n = 0;
  const app = express();
  app.use(express.json());
  app.use(idempotency({ store: memoryStore(), scope: () => 't1' }));
  app.post('/orders', (req, res) => res.status(201).json({ id: ++n, ...req.body }));
  app.use(errors);
  it('replays the first answer for the same key and body, refuses a different body', async () => {
    const a = await request(app).post('/orders').set('Idempotency-Key', 'key-12345').send({ x: 1 });
    const b = await request(app).post('/orders').set('Idempotency-Key', 'key-12345').send({ x: 1 });
    expect(a.status).toBe(201); expect(b.status).toBe(201);
    expect(b.body).toEqual(a.body);
    expect(b.headers['idempotent-replayed']).toBe('true');
    expect((await request(app).post('/orders').set('Idempotency-Key', 'key-12345').send({ x: 2 })).body.code).toBe('IDEMPOTENCY_MISMATCH');
    expect((await request(app).post('/orders').send({ x: 1 })).body.id).toBe(a.body.id + 1);
    expect((await request(app).post('/orders').set('Idempotency-Key', 'bad key!').send({})).body.code).toBe('IDEMPOTENCY_KEY_INVALID');
  });
});

describe('OpenAPI and shared shapes', () => {
  const Body = z.object({ poNumber: z.string(), total: z.number().optional() });
  const doc = openApi({ title: 'Test', version: '1', keyPrefix: 'qy', routes: [
    { method: 'get', path: '/shipment-projections', summary: 'List', query: ListQuery },
    { method: 'post', path: '/shipment-projections', summary: 'Create', body: Body, idempotent: true, statuses: { 201: 'Created' } },
    { method: 'get', path: '/shipment-projections/:id', summary: 'One', response: Body },
  ] });
  it('builds paths, parameters, bodies and the error shape', () => {
    expect(doc.openapi).toBe('3.1.0');
    expect(Object.keys(doc.paths)).toEqual(['/shipment-projections', '/shipment-projections/{id}']);
    const post = (doc.paths['/shipment-projections'] as any).post;
    expect(post.requestBody.content['application/json'].schema.required).toEqual(['poNumber']);
    expect(post.parameters.find((p: any) => p.name === 'Idempotency-Key')).toBeTruthy();
    expect((doc.paths['/shipment-projections'] as any).get.parameters.map((p: any) => p.name)).toEqual(['page', 'pageSize', 'since']);
    expect((doc.paths['/shipment-projections/{id}'] as any).get.parameters[0]).toMatchObject({ name: 'id', in: 'path' });
  });
  it('finds breaking changes', () => {
    const next = openApi({ title: 'Test', version: '2', keyPrefix: 'qy', routes: [
      { method: 'post', path: '/shipment-projections', summary: 'Create', body: Body.extend({ mode: z.string() }) },
    ] });
    expect(breakingChanges(doc, next)).toEqual(['GET /shipment-projections was removed', 'POST /shipment-projections body now requires mode', 'GET /shipment-projections/{id} was removed']);
    expect(breakingChanges(doc, doc)).toEqual([]);
  });
  it('writes money as a string and checks list queries', () => {
    expect(money(12500, 'INR')).toEqual({ amount: '12500.00', currency: 'INR' });
    expect(money(null, 'INR')).toBeNull();
    expect(ListQuery.parse({})).toEqual({ page: 1, pageSize: 50 });
    expect(() => ListQuery.parse({ pageSize: 500 })).toThrow();
    expect(new ApiError(404, 'Not found', 'NO').status).toBe(404);
  });
});

import { PurchaseOrderData, EVENT_DATA } from '../src/index.js';
describe('event contracts', () => {
  it('a purchase order event checks; a missing field is reported', () => {
    const ok = { poNumber: 'PO-1', erpId: 'E1', revision: 0, status: 'OPEN', poDate: '2026-12-01', currency: 'USD', total: { amount: '10.00', currency: 'USD' }, incoterms: 'FOB',
      buyer: { entity: null, name: null, email: null }, supplier: { code: 'S1', name: 'S', country: 'IN', city: null },
      lines: [{ lineNo: 1, itemCode: null, description: 'Pump', quantity: 4, uom: 'EA', needByDate: null, shipTo: null }] };
    expect(PurchaseOrderData.parse(ok).poNumber).toBe('PO-1');
    expect(PurchaseOrderData.safeParse({ ...ok, poNumber: undefined }).success).toBe(false);
    expect(Object.keys(EVENT_DATA)).toContain('shipment.created');
  });
});

describe('idempotency: the answer is stored before it is sent', () => {
  it('a retry sent the moment the first answer arrives gets the same answer, even from a slow store', async () => {
    const inner = memoryStore();
    // A store whose finish() takes a while, like a database under load.
    const slow = { ...inner, finish: async (...a: Parameters<typeof inner.finish>) => { await new Promise((r) => setTimeout(r, 50)); return inner.finish(...a); } };
    const app = express();
    app.use(express.json());
    app.use(idempotency({ store: slow, scope: () => 't1' }));
    let n = 0;
    app.post('/things', (_req, res) => { res.status(201).json({ id: ++n }); });
    const first = await request(app).post('/things').set('Idempotency-Key', 'retry-at-once-1').send({ a: 1 });
    const again = await request(app).post('/things').set('Idempotency-Key', 'retry-at-once-1').send({ a: 1 });
    expect(first.status).toBe(201);
    expect(again.status).toBe(201);
    expect(again.body).toEqual({ id: 1 });
    expect(again.headers['idempotent-replayed']).toBe('true');
    expect(n).toBe(1);
  });
});
