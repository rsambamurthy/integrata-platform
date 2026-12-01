import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import ExcelJS from 'exceljs';
import { generateSync } from 'otplib';
import { HttpError, ah, body, csrfGuard, errorHandler, healthHandler, noStore, securityHeaders, toCsv, validate, z,
  newTotp, verifyTotp, readWorkbook, rowsAsObjects, sheetsAsCsv, sheetFormat, parseCsv, writeWorkbook, officeAvailable, sheetTemplate, readSheet } from '../src/index.js';

function app() {
  const a = express();
  a.use(securityHeaders());
  a.use(express.json());
  a.get('/api/health', healthHandler({ check: async () => 1, version: 't' }));
  a.get('/api/down', healthHandler({ check: async () => { throw new Error('db'); } }));
  a.use('/api', noStore, csrfGuard({ exempt: (p) => p === '/billing/webhook' }));
  a.post('/api/things', body(z.object({ name: z.string().min(1, 'Name is required'), qty: z.number().int() })), (req, res) => res.json(req.body));
  a.post('/api/billing/webhook', (_q, r) => r.json({ ok: true }));
  a.post('/api/v1/orders', (_q, r) => r.json({ ok: true }));
  a.get('/api/boom', ah(async () => { throw new Error('secret internals'); }));
  a.get('/api/nope', ah(async () => { throw new HttpError(404, 'Not found', undefined, 'NO'); }));
  a.get('/api/many', ah(async () => { throw new HttpError(400, 'Bad', Array.from({ length: 50 }, (_, i) => i)); }));
  a.use(errorHandler());
  return a;
}

describe('security and errors', () => {
  it('sets security headers and no-store on the API', async () => {
    const r = await request(app()).post('/api/things').set('X-Requested-With', 'fetch').send({ name: 'A', qty: 1 });
    expect(r.status).toBe(200);
    expect(r.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(r.headers['cache-control']).toBe('no-store');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['permissions-policy']).toContain('camera=()');
    expect(r.headers['strict-transport-security']).toBeTruthy();
  });
  it('refuses writes without X-Requested-With (CSRF), except exempt paths and /v1', async () => {
    const r = await request(app()).post('/api/things').send({ name: 'A', qty: 1 });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('CSRF');
    expect((await request(app()).post('/api/billing/webhook').send({})).status).toBe(200);
    expect((await request(app()).post('/api/v1/orders').send({})).status).toBe(200);
    expect((await request(app()).get('/api/health')).body).toEqual({ ok: true, version: 't' });
  });
  it('validates bodies with plain messages', async () => {
    const r = await request(app()).post('/api/things').set('X-Requested-With', 'fetch').send({ name: '', qty: 1.5 });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Name is required');
    expect(r.body.details.length).toBe(2);
  });
  it('hides internals of unexpected errors and caps details at 20', async () => {
    const r = await request(app()).get('/api/boom');
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toContain('secret internals');
    expect((await request(app()).get('/api/nope')).body).toEqual({ error: 'Not found', code: 'NO' });
    expect((await request(app()).get('/api/many')).body.details.length).toBe(20);
    expect((await request(app()).get('/api/down')).status).toBe(503);
  });
  it('translates messages and details, maps product errors, explains upload errors', async () => {
    const a = express();
    a.get('/x/zod', ah(async () => { validate(z.object({ name: z.string({ message: 'Name is required' }) }), {}); }));
    a.get('/x/mine', ah(async () => { throw new Error('No values to set'); }));
    a.get('/x/coded', ah(async () => { throw Object.assign(new Error('No key'), { status: 401, code: 'API_KEY_MISSING' }); }));
    a.get('/x/upload', ah(async () => { throw Object.assign(new Error('File too large'), { name: 'MulterError', code: 'LIMIT_FILE_SIZE' }); }));
    a.use(errorHandler({
      translate: (m, req) => (req.get('x-lang') === 'ar' ? `ar:${m}` : m),
      map: (e) => (e instanceof Error && e.message === 'No values to set' ? new HttpError(400, 'Nothing to change.') : undefined),
    }));
    const z1 = await request(a).get('/x/zod').set('X-Lang', 'ar');
    expect(z1.body.error).toBe('ar:Name is required');
    expect(z1.body.details[0].message).toBe('ar:Name is required');
    expect((await request(a).get('/x/mine')).body).toEqual({ error: 'Nothing to change.' });
    expect((await request(a).get('/x/upload')).body).toEqual({ error: 'The file is too large.' });
    expect((await request(a).get('/x/coded')).body).toEqual({ error: 'No key', code: 'API_KEY_MISSING' });
  });
  it('adds product facts to the health answer', async () => {
    const a = express();
    a.get('/h', healthHandler({ version: '1', info: { mode: 'cloud' } }));
    expect((await request(a).get('/h')).body).toEqual({ ok: true, version: '1', mode: 'cloud' });
  });
  it('rejects bad JSON as the caller’s mistake', async () => {
    const r = await request(app()).post('/api/things').set('X-Requested-With', 'fetch').set('Content-Type', 'application/json').send('{bad');
    expect(r.status).toBe(400);
  });
  it('validate() throws a 400 HttpError', () => {
    expect(() => validate(z.object({ a: z.string() }), {})).toThrow(HttpError);
    expect(validate(z.object({ a: z.string() }), { a: 'x' })).toEqual({ a: 'x' });
  });
});

describe('CSV', () => {
  it('neutralises formulas and quotes', () => {
    expect(toCsv([['=SUM(A1)', 'a,b', 'say "hi"', null, 5]])).toBe(`'=SUM(A1),"a,b","say ""hi""",,5\r\n`);
  });
  it('parses comma, semicolon and quoted CSV', () => {
    expect(parseCsv('a,b\n"1,5",x\n\n')).toEqual([['a', 'b'], ['1,5', 'x']]);
    expect(parseCsv('a;b\r\n1;2')).toEqual([['a', 'b'], ['1', '2']]);
  });
});

describe('two-step sign-in', () => {
  it('creates a secret with a QR code and checks codes', async () => {
    const t = await newTotp({ issuer: 'Quayly (acme)', account: 'a@acme.test' });
    expect(t.otpauthUrl).toMatch(/^otpauth:\/\/totp\//);
    expect(t.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(verifyTotp(t.secret, generateSync({ secret: t.secret }))).toBe(true);
    expect(verifyTotp(t.secret, '000000')).toBe(false);
    expect(verifyTotp(t.secret, 'abc')).toBe(false);
    expect(verifyTotp(null, '123456')).toBe(false);
  });
});

describe('spreadsheets', () => {
  async function sample() {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Rates');
    ws.addRow(['Origin', 'Destination', 'Rate (USD)', 'Valid until', 'Origin']);
    ws.addRow(['Chennai', 'Hong Kong', 1250.5, new Date('2026-12-31T00:00:00Z'), 'x']);
    ws.addRow([]);
    ws.addRow(['Nhava Sheva', 'Jebel Ali', { formula: '600*2', result: 1200 }, '', '']);
    wb.addWorksheet('Hidden').state = 'hidden';
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
  it('knows formats from the first bytes', async () => {
    expect(sheetFormat(await sample())).toBe('xlsx');
    expect(sheetFormat(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 1, 2]))).toBe('xls');
    expect(sheetFormat(Buffer.from('a,b\n1,2'), 'x.csv')).toBe('csv');
    expect(sheetFormat(Buffer.from([0, 1, 2, 3, 0]), 'x.bin')).toBe(null);
  });
  it('reads xlsx into values, text and objects (formulas by result, dates as ISO, duplicate headers numbered)', async () => {
    const [s, ...rest] = await readWorkbook(await sample());
    expect(rest).toEqual([]);
    expect(s.name).toBe('Rates');
    expect(s.rows.length).toBe(3);
    const objs = rowsAsObjects(s);
    expect(objs[0]).toMatchObject({ Origin: 'Chennai', 'Rate (USD)': 1250.5, 'Valid until': '2026-12-31T00:00:00.000Z', Origin_1: 'x' });
    expect(objs[1]['Rate (USD)']).toBe(1200);
    const csv = await sheetsAsCsv(await sample());
    expect(csv[0].csv.split('\n')[1]).toContain('Chennai,Hong Kong,1250.5');
  });
  it('reads CSV files', async () => {
    const [s] = await readWorkbook(Buffer.from('Origin,Rate\nChennai,10'), { filename: 'rates.csv' });
    expect(rowsAsObjects(s)).toEqual([{ Origin: 'Chennai', Rate: '10' }]);
  });
  it('refuses what is not a spreadsheet', async () => {
    await expect(readWorkbook(Buffer.from([0, 1, 2, 0]), { filename: 'a.bin' })).rejects.toThrow(/not a spreadsheet/);
  });
  it.runIf(officeAvailable())('converts old .xls files with LibreOffice', async () => {
    const { convert } = await import('../src/office.js');
    const xls = await convert(await sample(), 'xlsx', 'xls');
    expect(xls && sheetFormat(xls)).toBe('xls');
    const [s] = await readWorkbook(xls!, { filename: 'rates.xls' });
    expect(rowsAsObjects(s)[0]).toMatchObject({ Origin: 'Chennai', Destination: 'Hong Kong' });
  });
  it('explains old files when LibreOffice is missing', async () => {
    process.env.OFFICE_CONVERTER = 'off';
    try { await expect(readWorkbook(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0, 0]), { filename: 'a.xls' })).rejects.toThrow(/save it as .xlsx/); }
    finally { delete process.env.OFFICE_CONVERTER; }
  });
  it('writes workbooks and import templates that read back', async () => {
    const buf = await writeWorkbook([{ name: 'Rates', rows: [['A', 'B'], [1, 'x']] }]);
    expect(rowsAsObjects((await readWorkbook(buf))[0])).toEqual([{ A: 1, B: 'x' }]);
    const tpl = await sheetTemplate({ sheet: 'Data', columns: [{ header: 'Name', required: true }, { header: 'Due', type: 'date' }], help: [['Name', 'who']] });
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(tpl as any);
    wb.getWorksheet('Data')!.addRow(['Acme', new Date('2026-01-02T00:00:00Z')]);
    const rows = await readSheet(Buffer.from(await wb.xlsx.writeBuffer()), { sheet: 'Data', columns: [{ header: 'Name', required: true }, { header: 'Due', type: 'date' }] });
    expect(rows.map((r) => [r.get('Name'), r.get('Due')])).toEqual([['Acme', '2026-01-02']]);
  });
});
