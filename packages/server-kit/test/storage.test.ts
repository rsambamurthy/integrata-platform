import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import express from 'express';
import request from 'supertest';
import {
  createStorage, storageConfigFromEnv, storageEnvShape, storageEnvProblems, sniffType, pdfLooksActive, cleanFileName, typesInWords, safeKey,
  scanBuffer, clamScan, z, errorHandler, ah, PDF, PNG, JPEG, WEBP, HEIC, DOCX, XLSX, CSV, DEFAULT_TYPES, HttpError, type Storage,
} from '../src/index.js';

const pdf = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF');
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(24)]);
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(24)]);
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(16)]);
const ftyp = (major: string, ...compat: string[]) => {
  const body = Buffer.concat([Buffer.from('ftyp'), Buffer.from(major), Buffer.alloc(4), ...compat.map((c) => Buffer.from(c))]);
  const size = Buffer.alloc(4); size.writeUInt32BE(body.length + 4);
  return Buffer.concat([size, body, Buffer.alloc(16)]);
};
const zip = (...parts: string[]) => {
  const head = Buffer.alloc(30); head.writeUInt32LE(0x04034b50, 0);
  return Buffer.concat([head, Buffer.from(parts.join('\0')), Buffer.alloc(32)]);
};

describe('sniffType', () => {
  it('knows every Integrata file type from its bytes', () => {
    expect(sniffType(pdf)).toBe(PDF);
    expect(sniffType(png)).toBe(PNG);
    expect(sniffType(jpg)).toBe(JPEG);
    expect(sniffType(webp)).toBe(WEBP);
    expect(sniffType(ftyp('heic', 'mif1', 'heic'))).toBe(HEIC);
    expect(sniffType(ftyp('mif1', 'mif1', 'heic'))).toBe(HEIC);
    expect(sniffType(zip('[Content_Types].xml', 'word/document.xml'))).toBe(DOCX);
    expect(sniffType(zip('[Content_Types].xml', 'xl/workbook.xml'))).toBe(XLSX);
  });

  it('refuses look-alikes: executables, AVIF, macro Office files, plain zips', () => {
    expect(sniffType(Buffer.from('MZ\x90\x00'))).toBeNull();
    expect(sniffType(ftyp('avif', 'mif1', 'avif'))).toBeNull();
    expect(sniffType(ftyp('mif1', 'mif1', 'avif'))).toBeNull();
    expect(sniffType(zip('word/document.xml', 'word/vbaProject.bin'))).toBeNull();
    expect(sniffType(zip('xl/workbook.xml', 'xl/vbaProject.bin'))).toBeNull();
    expect(sniffType(zip('readme.txt'))).toBeNull();
  });

  it('accepts CSV only for a .csv name with plain UTF-8 text', () => {
    const csv = Buffer.from('date,amount,narration\n2026-12-01,1500.00,TNEB — ₹ bill\n');
    expect(sniffType(csv, { fileName: 'bank.csv' })).toBe(CSV);
    expect(sniffType(csv)).toBeNull();
    expect(sniffType(csv, { fileName: 'bank.txt' })).toBeNull();
    expect(sniffType(Buffer.from([0x61, 0x2c, 0x00, 0x62]), { fileName: 'x.csv' })).toBeNull();
    expect(sniffType(Buffer.from([0x61, 0xff, 0xfe, 0x62]), { fileName: 'x.csv' })).toBeNull();
    // A multi-byte character cut at the 64 KB edge is still text.
    const big = Buffer.from('a,'.repeat(32 * 1024 - 1) + 'é'.repeat(100));
    expect(sniffType(big, { fileName: 'big.csv' })).toBe(CSV);
  });

  it('spots PDFs that carry scripts or auto-run actions', () => {
    expect(pdfLooksActive(Buffer.from('%PDF-1.4 /OpenAction << /JS (app.alert(1)) >>'))).toBe(true);
    expect(pdfLooksActive(Buffer.from('%PDF-1.4 /Launch /F (cmd.exe)'))).toBe(true);
    expect(pdfLooksActive(pdf)).toBe(false);
  });
});

describe('file names and keys', () => {
  it('cleans names the way VendorGate always has, and drops folders, control characters and leading dots', () => {
    expect(cleanFileName('Invoice #42 (final).pdf')).toBe('Invoice _42 (final).pdf');
    expect(cleanFileName('../../etc/passwd')).toBe('passwd');
    expect(cleanFileName('C:\\Users\\me\\bill.pdf')).toBe('bill.pdf');
    expect(cleanFileName('.htaccess')).toBe('htaccess');
    expect(cleanFileName('bad\u0000\u001fname.pdf')).toBe('badname.pdf');
    expect(cleanFileName('....', { fallback: 'document.pdf' })).toBe('document.pdf');
    expect(cleanFileName('a'.repeat(200) + '.pdf')).toHaveLength(120);
  });

  it('keeps letters of any language only when asked', () => {
    expect(cleanFileName('மின் கட்டணம்.pdf')).toMatch(/^_+ _+\.pdf$/);
    expect(cleanFileName('மின் கட்டணம்.pdf', { unicode: true })).toBe('மின் கட்டணம்.pdf');
    expect(cleanFileName('فاتورة.pdf', { unicode: true })).toBe('فاتورة.pdf');
    expect(cleanFileName('a<b>"c".pdf', { unicode: true })).toBe('a_b__c_.pdf');
  });

  it('refuses storage keys that could escape their folder', () => {
    expect(safeKey('t1/v1/abc.pdf')).toBe('t1/v1/abc.pdf');
    expect(() => safeKey('../etc/passwd')).toThrow();
    expect(() => safeKey('/abs/key')).toThrow();
    expect(() => safeKey('t1/a b.pdf')).toThrow();
  });

  it('names the accepted types in plain English, as VendorGate did', () => {
    expect(typesInWords(DEFAULT_TYPES)).toBe('PDF, PNG or JPG');
    expect(typesInWords([...DEFAULT_TYPES, DOCX])).toBe('Word (.docx), PDF, PNG or JPG');
    expect(typesInWords([PDF])).toBe('PDF');
  });
});

describe('createStorage (local driver)', () => {
  let dir: string;
  let storage: Storage;
  beforeAll(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kit-storage-'));
    storage = await createStorage({ driver: 'local', localDir: dir });
  });
  afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }); });

  it('stores an upload under tenant/folder with a random name, and reports what to save on the row', async () => {
    const r = await storage.storeUpload('t1', 'v9', { buffer: pdf, originalname: 'GST certificate.pdf' });
    expect(r).toMatchObject({ storageDriver: 'local', mimeType: PDF, size: pdf.length, scanStatus: 'SKIPPED', fileName: 'GST certificate.pdf' });
    expect(r.storagePath).toMatch(/^t1\/v9\/[0-9a-f-]{36}\.pdf$/);
    expect(r.sha256).toBe(crypto.createHash('sha256').update(pdf).digest('hex'));
    expect(await storage.readBytes(r)).toEqual(pdf);
    await storage.removeStored(r);
    await expect(fs.access(path.join(dir, r.storagePath))).rejects.toThrow();
  });

  it('refuses a file whose bytes are not an allowed type, with VendorGate’s wording and a code', async () => {
    const fake = { buffer: Buffer.from('MZ\x90\x00 not a pdf'), originalname: 'invoice.pdf' };
    await expect(storage.storeUpload('t1', 'v9', fake)).rejects.toMatchObject({ status: 400, code: 'TYPE_NOT_ALLOWED', message: 'Only real PDF, PNG or JPG files are accepted (the file’s contents don’t match)' });
    const word = { buffer: zip('word/document.xml'), originalname: 'draft.docx' };
    await expect(storage.storeUpload('t1', 'v9', word)).rejects.toMatchObject({ status: 400 });
    await expect(storage.storeUpload('t1', 'c1', word, { types: [PDF, DOCX] })).resolves.toMatchObject({ mimeType: DOCX });
    await expect(storage.storeUpload('t1', 'c1', fake, { types: [PDF, DOCX] })).rejects.toThrow('Only real Word (.docx) or PDF files are accepted');
  });

  it('refuses active PDFs and files over the size limit', async () => {
    await expect(storage.storeUpload('t1', 'v9', { buffer: Buffer.from('%PDF-1.4 /JavaScript (x)'), originalname: 'a.pdf' }))
      .rejects.toThrow('This PDF contains scripts or auto-run actions');
    const big = Buffer.concat([pdf, Buffer.alloc(2 * 1024 * 1024)]);
    await expect(storage.storeUpload('t1', 'v9', { buffer: big, originalname: 'a.pdf' }, { maxBytes: 2 * 1024 * 1024 }))
      .rejects.toMatchObject({ status: 413, code: 'TOO_LARGE', message: 'This file is too large (the limit is 2 MB)' });
  });

  it('checks without storing, for callers that choose their own key', async () => {
    const c = await storage.checkUpload({ buffer: png, originalname: 'photo of bill.png' }, { types: [PNG] });
    expect(c).toMatchObject({ mimeType: PNG, ext: '.png', fileName: 'photo of bill.png', scanStatus: 'SKIPPED' });
    expect(await fs.readdir(dir)).not.toContain('photo of bill.png');
  });

  it('streams local files inline in a locked-down sandbox, or as a download', async () => {
    const r = await storage.storeUpload('t1', 'v9', { buffer: pdf, originalname: 'bill "1".pdf' });
    const app = express();
    app.get('/f', ah((_req, res) => storage.sendStoredFile(res, r)));
    app.get('/d', ah((_req, res) => storage.sendStoredFile(res, r, { disposition: 'attachment' })));
    const res = await request(app).get('/f').buffer(true).parse((res, cb) => { const c: Buffer[] = []; res.on('data', (d) => c.push(d)); res.on('end', () => cb(null, Buffer.concat(c))); });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe(PDF);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain('sandbox');
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(res.headers['content-disposition']).toBe('inline; filename="bill%20_1_.pdf"');
    expect(res.body).toEqual(pdf);
    const d = await request(app).get('/d');
    expect(d.headers['content-disposition']).toMatch(/^attachment; /);
  });

  it('a missing local file answers 404 NOT_FOUND (it used to be a generic 500)', async () => {
    const app = express();
    app.get('/f', ah((_req, res) => storage.sendStoredFile(res, { storagePath: 't1/v9/gone.pdf', storageDriver: 'local', fileName: 'gone.pdf', mimeType: PDF })));
    app.use(errorHandler());
    const res = await request(app).get('/f');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'This file is no longer available', code: 'NOT_FOUND' });
  });

  it('refuses a row stored with a driver this server doesn’t have', () => {
    expect(() => storage.driverFor('azure')).toThrow(HttpError);
    expect(storage.driverFor('local')).toBe(storage.primary);
    expect(storage.status()).toEqual({ driver: 'local', scan: 'none', bucket: undefined });
  });
});

/** A stand-in clamd: answers each INSTREAM with the reply chosen for the bytes it received. */
function fakeClamd(reply: (bytes: Buffer) => string | null) {
  const server = net.createServer((sock) => {
    let got = Buffer.alloc(0);
    sock.on('data', (d) => {
      got = Buffer.concat([got, d]);
      if (got.length >= 14 && got.subarray(got.length - 4).equals(Buffer.alloc(4))) {
        const payload = got.subarray(10, got.length - 4).subarray(4);
        const r = reply(payload);
        if (r === null) sock.destroy(); else sock.end(r + '\0');
      }
    });
  });
  return new Promise<{ port: number; close: () => Promise<void> }>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve({ port: (server.address() as net.AddressInfo).port, close: () => new Promise((r) => server.close(() => r())) })));
}

describe('virus scan (ClamAV)', () => {
  it('reads clean, infected and odd answers', async () => {
    const clamd = await fakeClamd((b) => (b.includes(Buffer.from('EICAR')) ? 'stream: Eicar-Test-Signature FOUND' : 'stream: OK'));
    await expect(scanBuffer(pdf, { host: '127.0.0.1', port: clamd.port })).resolves.toEqual({ clean: true });
    await expect(clamScan(Buffer.from('xx EICAR xx'), '127.0.0.1', clamd.port)).resolves.toEqual({ clean: false, signature: 'Eicar-Test-Signature' });
    await clamd.close();
    const odd = await fakeClamd(() => 'INSTREAM size limit exceeded. ERROR');
    await expect(scanBuffer(pdf, { host: '127.0.0.1', port: odd.port })).rejects.toThrow('ClamAV: INSTREAM size limit exceeded. ERROR');
    await odd.close();
  });

  it('marks clean uploads CLEAN, refuses infected ones, and answers 503 when the scanner is down', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kit-scan-'));
    const clamd = await fakeClamd((b) => (b.includes(Buffer.from('EICAR')) ? 'stream: Eicar-Test-Signature FOUND' : 'stream: OK'));
    const storage = await createStorage({ driver: 'local', localDir: dir, scan: { provider: 'clamav', host: '127.0.0.1', port: clamd.port } });
    await expect(storage.storeUpload('t1', 'v1', { buffer: pdf, originalname: 'a.pdf' })).resolves.toMatchObject({ scanStatus: 'CLEAN' });
    const infected = Buffer.concat([pdf, Buffer.from(' EICAR ')]);
    await expect(storage.storeUpload('t1', 'v1', { buffer: infected, originalname: 'a.pdf' })).rejects.toMatchObject({ status: 400, code: 'INFECTED' });
    await expect(storage.checkUpload({ buffer: infected, originalname: 'a.pdf' }, { scan: 'later' })).resolves.toMatchObject({ scanStatus: 'PENDING' });
    await clamd.close();
    await expect(storage.storeUpload('t1', 'v1', { buffer: pdf, originalname: 'a.pdf' })).rejects.toMatchObject({ status: 503, code: 'SCAN_UNAVAILABLE' });
    await fs.rm(dir, { recursive: true, force: true });
  });
});

describe('cloud drivers (signed links, no network needed)', () => {
  it('S3-compatible: a private object behind a 60-second signed link with the stored type and name', async () => {
    const storage = await createStorage({ driver: 's3', localDir: os.tmpdir(), s3: { bucket: 'documents', region: 'auto', endpoint: 'https://storage.example.test', accessKeyId: 'AKIDEXAMPLE', secretAccessKey: 'secret', forcePathStyle: true } });
    const doc = { storagePath: 'park-avenue/2026/12/doc_1/v1', storageDriver: 's3', fileName: 'tneb bill.pdf', mimeType: PDF };
    const r = await storage.readForDownload(doc);
    expect('url' in r).toBe(true);
    const u = new URL((r as { url: string }).url);
    expect(u.host).toBe('storage.example.test');
    expect(u.pathname).toBe('/documents/park-avenue/2026/12/doc_1/v1');
    expect(u.searchParams.get('X-Amz-Expires')).toBe('60');
    expect(u.searchParams.get('response-content-type')).toBe(PDF);
    expect(u.searchParams.get('response-content-disposition')).toBe('inline; filename="tneb%20bill.pdf"');
    const dl = await storage.readForDownload({ ...doc, mimeType: XLSX, fileName: 'ledger.xlsx' }, { disposition: 'attachment', expiresInSeconds: 30 });
    const du = new URL((dl as { url: string }).url);
    expect(du.searchParams.get('X-Amz-Expires')).toBe('30');
    expect(du.searchParams.get('response-content-disposition')).toMatch(/^attachment; /);
    expect(storage.status()).toEqual({ driver: 's3', scan: 'none', bucket: 'documents' });
    // Rows stored locally before the move to the cloud still open.
    expect(storage.driverFor('local').name).toBe('local');

    const app = express();
    app.get('/f', ah((_req, res) => storage.sendStoredFile(res, doc)));
    const res = await request(app).get('/f');
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('X-Amz-Signature=');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('Azure: a read-only SAS link that ends after 60 seconds', async () => {
    const key = Buffer.from('not-a-real-key-not-a-real-key-00').toString('base64');
    const storage = await createStorage({ driver: 'azure', localDir: os.tmpdir(), azure: { connectionString: `DefaultEndpointsProtocol=https;AccountName=kittest;AccountKey=${key};EndpointSuffix=core.windows.net`, container: 'documents' } });
    const before = Date.now();
    const r = await storage.readForDownload({ storagePath: 't1/v1/a.pdf', storageDriver: 'azure', fileName: 'a.pdf', mimeType: PDF });
    const u = new URL((r as { url: string }).url);
    expect(u.host).toBe('kittest.blob.core.windows.net');
    expect(u.searchParams.get('sp')).toBe('r');
    const ends = Date.parse(u.searchParams.get('se')!);
    expect(ends - before).toBeGreaterThan(50_000);
    expect(ends - before).toBeLessThan(70_000);
    expect(u.searchParams.get('rscd')).toBe('inline; filename="a.pdf"');
  });

  it('refuses a cloud driver without its settings', async () => {
    await expect(createStorage({ driver: 's3', localDir: os.tmpdir() })).rejects.toThrow('needs its settings');
  });
});

describe('settings from the environment', () => {
  const schema = z.object({ ...storageEnvShape({ azureContainer: 'vendor-documents' }) });

  it('defaults to local storage with no scan, keeping VendorGate’s variable names', () => {
    const e = schema.parse({});
    expect(e).toMatchObject({ STORAGE_DRIVER: 'local', S3_REGION: 'ap-south-1', AZURE_STORAGE_CONTAINER: 'vendor-documents', SCAN_PROVIDER: 'none', CLAMAV_PORT: 3310 });
    expect(storageConfigFromEnv(e, { localDir: '/data' })).toMatchObject({ driver: 'local', localDir: '/data', s3: undefined, scan: { provider: 'none' } });
  });

  it('builds S3 settings for a Railway bucket and lists what is missing', () => {
    const e = schema.parse({ STORAGE_DRIVER: 's3', S3_BUCKET: 'documents', S3_ENDPOINT: 'https://storage.railway.app', S3_REGION: 'auto', S3_ACCESS_KEY_ID: 'a', S3_SECRET_ACCESS_KEY: 'b', S3_FORCE_PATH_STYLE: 'false', CLAMAV_PORT: '3311' });
    expect(storageConfigFromEnv(e, { localDir: '/data' })).toMatchObject({ driver: 's3', s3: { bucket: 'documents', endpoint: 'https://storage.railway.app', region: 'auto', forcePathStyle: false }, scan: { port: 3311 } });
    expect(storageEnvProblems(schema.parse({ STORAGE_DRIVER: 's3' }))).toEqual(['STORAGE_DRIVER=s3 needs S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY']);
    expect(() => storageConfigFromEnv(schema.parse({ STORAGE_DRIVER: 'azure' }), { localDir: '/d' })).toThrow('AZURE_STORAGE_CONNECTION_STRING');
  });
});
