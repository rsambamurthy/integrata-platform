import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { ApiError, deliveryOutcome, envelope, EVENT_DATA, FreightQuotationData, inboundEvents, RETRY_DELAYS, webhookHeaders } from '../src/index.js';

const secret = 'whsec_test_secret_0123456789';
const token = 'tok_abcdefghijklmnop';
const applied: string[] = [];

function app() {
  const a = express();
  a.use(express.json({ verify: (req, _res, buf) => { (req as any).rawBody = buf; } }));
  a.post('/inbound/:token', inboundEvents({
    findLink: async (t) => (t === token ? { secret, name: 'Acme' } : t === 'tok_suspended_workspace' ? (() => { throw new ApiError(403, 'This workspace is not active'); })() : null),
    apply: async (_l, env, delivery) => {
      if (applied.includes(delivery)) return { result: 'already applied' };
      applied.push(delivery);
      return { result: `applied ${env.event}` };
    },
  }));
  a.use((err: any, _req: any, res: any, _next: any) => res.status(err.status ?? 500).json({ error: err.message, code: err.code, details: err.details }));
  return a;
}
const send = (env: object, o: { secret?: string; token?: string; delivery?: string; ts?: number; event?: string } = {}) => {
  const body = JSON.stringify(env);
  const h = webhookHeaders({ secret: o.secret ?? secret, body, event: o.event ?? (env as any).event, delivery: o.delivery ?? 'dlv_1', product: 'VendorGate', timestamp: o.ts });
  return request(app()).post(`/inbound/${o.token ?? token}`).set(h).send(body);
};

const enquiry = {
  freightEnquiry: {
    id: 'fe_1', number: 'FE-2026-0001', status: 'REQUESTED', purchaseOrders: [{ poErpId: 'ERP-1', poNumber: 'PO-1' }], mode: 'FCL', incoterms: 'FOB Ningbo',
    origin: { name: 'Ningbo', port: 'CNNGB', country: 'CN' }, destination: { name: 'Chennai', port: 'INMAA', country: 'IN' },
    readyDate: '2027-01-05', deliverBy: '2027-02-10', quoteBy: '2026-12-05T12:00:00Z',
    cargo: { commodity: 'Pumps', packages: 12, grossWeightKg: 4800, volumeCbm: 22.5, containers: [{ type: '20GP', count: 1 }], dangerousGoods: false },
    notes: null, requestedBy: { name: 'Priya Shah', email: 'priya@acme.test' },
  },
};

describe('inbound events', () => {
  it('applies a signed event once, checked against its contract', async () => {
    const env = envelope({ event: 'freight_enquiry.requested', product: 'vendorgate', tenant: 'acme', data: enquiry });
    const a = await send(env, { delivery: 'dlv_once' });
    expect(a.status).toBe(200);
    expect(a.body).toEqual({ received: true, result: 'applied freight_enquiry.requested' });
    expect((await send(env, { delivery: 'dlv_once' })).body.result).toBe('already applied');
  });
  it('refuses unknown addresses, wrong secrets, old deliveries and mismatched event headers', async () => {
    const env = envelope({ event: 'freight_enquiry.requested', product: 'vendorgate', tenant: 'acme', data: enquiry });
    expect((await send(env, { token: 'tok_unknownunknownxx' })).body.code).toBe('NO_LINK');
    expect((await send(env, { token: 'tok_suspended_workspace' })).status).toBe(403);
    expect((await send(env, { secret: 'whsec_other' })).body.code).toBe('BAD_SIGNATURE');
    expect((await send(env, { ts: Math.floor(Date.now() / 1000) - 3600 })).body.code).toBe('STALE');
    expect((await send(env, { event: 'freight_enquiry.cancelled' })).body.code).toBe('BAD_ENVELOPE');
  });
  it('checks data of known events (at most 20 problems) and passes unknown events through', async () => {
    const bad = await send(envelope({ event: 'freight_enquiry.requested', product: 'vendorgate', tenant: 'acme', data: { freightEnquiry: { id: 'x' } } }));
    expect(bad.status).toBe(422);
    expect(bad.body.code).toBe('BAD_EVENT_DATA');
    expect(bad.body.details.length).toBeLessThanOrEqual(20);
    expect((await send(envelope({ event: 'something.happened', product: 'vendorgate', tenant: 'acme', data: { any: 1 } }), { delivery: 'dlv_x' })).body.result).toBe('applied something.happened');
  });
});

describe('contracts', () => {
  it('every freight event has a contract, and quotations carry sell prices only', () => {
    for (const e of ['readiness_notice.submitted', 'freight_enquiry.requested', 'freight_quotation.sent', 'freight_quotation.accepted', 'transport_document.issued', 'freight_invoice.issued']) expect(EVENT_DATA).toHaveProperty(e);
    const q = { enquiryId: 'fe_1', number: 'QT-1', currency: 'USD', validUntil: '2026-12-20', terms: null, document: null,
      options: [{ index: 0, label: 'Option A', mode: 'FCL', transitDays: 21, tax: null, total: { amount: '1450.00', currency: 'USD' },
        sections: [{ name: 'Ocean freight', subtotal: { amount: '1450.00', currency: 'USD' }, charges: [{ description: 'Ocean freight 20GP', basis: 'per container', quantity: 1, rate: { amount: '1450.00', currency: 'USD' }, amount: { amount: '1450.00', currency: 'USD' } }] }] }] };
    const parsed = FreightQuotationData.parse({ freightQuotation: { ...q, options: [{ ...q.options[0], buyRate: 900, agent: 'Partner Co' }] } });
    expect(JSON.stringify(parsed)).not.toMatch(/buyRate|Partner Co/); // unknown fields are dropped, so buy prices can never pass through
  });
  it('retries follow the schedule, then give up', () => {
    expect(deliveryOutcome(1, true, RETRY_DELAYS).status).toBe('SENT');
    expect(deliveryOutcome(1, false, RETRY_DELAYS, 0)).toEqual({ status: 'FAILED', nextAttemptAt: new Date(60_000) });
    expect(deliveryOutcome(RETRY_DELAYS.length + 1, false, RETRY_DELAYS).status).toBe('GAVE_UP');
  });
});
