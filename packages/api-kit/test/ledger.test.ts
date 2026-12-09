import { describe, expect, it } from 'vitest';
import { ledgerClient, ledgerPlatform, LedgerError } from '../src/index.js';

/** A fake Ledger: records each call and answers what the test says. */
function fake(answer: (url: string, init: RequestInit) => { status: number; body?: unknown }) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const a = answer(url, init);
    return new Response(a.body === undefined ? '' : JSON.stringify(a.body), { status: a.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe('Integrata Ledger client', () => {
  it('creates a company and issues a key with the platform token', async () => {
    const { f, calls } = fake((url) => (url.endsWith('/companies') ? { status: 201, body: { id: 'c1', name: 'Park Avenue' } } : { status: 201, body: { id: 'k1', key: 'lg_x', shown: 'lg_x…', product: 'gold', productTenant: 'a1', permissions: [] } }));
    const p = ledgerPlatform({ url: 'https://ledger.example/', platformToken: 'tok', fetch: f });
    const c = await p.createCompany({ name: 'Park Avenue', template: 'ASSOCIATION' });
    const k = await p.issueKey(c.id, { name: 'SmartAppt Gold', product: 'gold', productTenant: 'a1' });
    expect(k.key).toBe('lg_x');
    expect(calls[0].url).toBe('https://ledger.example/api/platform/companies');
    expect(calls[1].url).toBe('https://ledger.example/api/platform/companies/c1/api-keys');
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe('Bearer tok');
    expect(JSON.parse(calls[1].init.body as string)).toEqual({ name: 'SmartAppt Gold', product: 'gold', productTenant: 'a1' });
  });

  it('posts a voucher with its Idempotency-Key and reads reports with query strings', async () => {
    const { f, calls } = fake(() => ({ status: 200, body: { id: 'v1', number: 'RV-2026-27-0001' } }));
    const l = ledgerClient({ url: 'https://ledger.example', key: 'lg_abc', fetch: f });
    await l.vouchers.create({ type: 'RV' }, 'receipt:42');
    await l.reports.profitAndLoss('2026-04-01', '2027-03-31');
    expect((calls[0].init.headers as Record<string, string>)['idempotency-key']).toBe('receipt:42');
    expect(calls[0].url).toBe('https://ledger.example/api/v1/vouchers');
    expect(calls[1].url).toBe('https://ledger.example/api/v1/reports/profit-and-loss?from=2026-04-01&to=2027-03-31');
    expect(calls[1].init.body).toBeUndefined();
    await l.reports.accountTotals({ to: '2027-03-31' });
    expect(calls[2].url).toBe('https://ledger.example/api/v1/reports/account-totals?to=2027-03-31');
    await l.reports.vouchers({ to: '2027-03-31', accounts: ['1001', '1002'] });
    expect(calls[3].url).toBe('https://ledger.example/api/v1/reports/vouchers?to=2027-03-31&accounts=1001%2C1002');
    await l.handover({ user: { ref: 'u-1', name: 'Asha' }, returnUrl: 'https://gold.example/' });
    expect(calls[4]).toMatchObject({ url: 'https://ledger.example/api/v1/handover', init: { method: 'POST' } });
  });

  it('keeps a product record in step: PUT the entry, POST a cancel, with the reference escaped', async () => {
    const { f, calls } = fake(() => ({ status: 200, body: { result: 'CREATED', voucher: { id: 'v1', number: 'RV-1', status: 'POSTED' } } }));
    const l = ledgerClient({ url: 'https://ledger.example', key: 'lg_abc', fetch: f });
    expect((await l.vouchers.syncExternal('je/1', { type: 'RV', status: 'POSTED' })).result).toBe('CREATED');
    await l.vouchers.cancelExternal('je/1', 'Deleted in Gold');
    expect(calls[0].init.method).toBe('PUT');
    expect(calls[0].url).toBe('https://ledger.example/api/v1/vouchers/external/je%2F1');
    expect(calls[1].url).toBe('https://ledger.example/api/v1/vouchers/external/je%2F1/cancel');
    expect(JSON.parse(calls[1].init.body as string)).toEqual({ reason: 'Deleted in Gold' });
  });

  it("turns Ledger's error body into a LedgerError with its code and details", async () => {
    const { f } = fake(() => ({ status: 422, body: { error: 'Debits and credits differ', code: 'INVALID_VOUCHER', details: [{ path: 'lines' }] } }));
    const l = ledgerClient({ url: 'https://ledger.example', key: 'lg_abc', fetch: f });
    const e = await l.vouchers.create({}).catch((x) => x);
    expect(e).toBeInstanceOf(LedgerError);
    expect(e).toMatchObject({ status: 422, code: 'INVALID_VOUCHER', message: 'Debits and credits differ', details: [{ path: 'lines' }] });
  });

  it('says when Ledger cannot be reached', async () => {
    const f = (async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch;
    const e = await ledgerClient({ url: 'https://ledger.example', key: 'k', fetch: f }).company().catch((x) => x);
    expect(e).toMatchObject({ status: 0, code: 'LEDGER_UNREACHABLE' });
  });
});
