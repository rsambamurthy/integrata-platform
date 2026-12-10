/**
 * File storage for every Integrata product (Integrata Standard: "Files — storage driver from the kit (local, S3, Azure Blob)
 * with virus-scan hook"). Moved here from VendorGate's `integrations/storage`.
 *
 *   const storage = await createStorage(storageConfigFromEnv(env, { localDir: env.UPLOAD_DIR }));
 *   const stored = await storage.storeUpload(tenantId, 'contracts/42', req.file, { types: [PDF, DOCX] });
 *   await storage.sendStoredFile(res, row);
 *
 * Every upload is sniffed (the real type from its bytes), refused when the type isn't allowed or a PDF carries scripts,
 * optionally scanned by ClamAV, and given a clean file name and a SHA-256. Storage keys are never built from names people type.
 */
import crypto from 'node:crypto';
import type { Response } from 'express';
import { z } from 'zod';
import { HttpError } from '../http.js';
import { logger as defaultLogger, type Logger } from '../logger.js';
import { localDriver, contentDisposition, type DriverName, type ReadOptions, type StorageDriver } from './drivers.js';
import { scanBuffer } from './scan.js';
import { DEFAULT_TYPES, FILE_TYPES, PDF, cleanFileName, pdfLooksActive, sniffType, typesInWords, type FileType } from './types.js';
import type { S3Config } from './s3.js';
import type { AzureConfig } from './azure.js';

export { safeKey, localDriver, contentDisposition, type StorageDriver, type DriverName, type ReadOptions } from './drivers.js';
export { scanBuffer, clamScan, type ScanResult } from './scan.js';
export { sniffType, pdfLooksActive, cleanFileName, typesInWords, FILE_TYPES, DEFAULT_TYPES, PDF, PNG, JPEG, WEBP, HEIC, DOCX, XLSX, CSV, type FileType } from './types.js';
export type { S3Config } from './s3.js';
export type { AzureConfig } from './azure.js';

export type ScanStatus = 'CLEAN' | 'PENDING' | 'SKIPPED';

export interface StorageConfig {
  driver: DriverName;
  /** Folder for the local driver. Always set: files stored locally before a move to the cloud stay readable. */
  localDir: string;
  s3?: S3Config;
  azure?: AzureConfig;
  scan?: { provider: 'none' | 'clamav'; host?: string; port?: number; timeoutMs?: number };
  /** Types accepted when a caller names none (default PDF, PNG, JPG). */
  defaultTypes?: readonly string[];
  logger?: Logger;
}

/** What a stored upload is — the columns a product saves on its row. */
export interface StoredFile {
  storagePath: string;
  storageDriver: DriverName;
  mimeType: FileType;
  size: number;
  sha256: string;
  scanStatus: ScanStatus;
  fileName: string;
}

/** A checked upload not yet written (`checkUpload`), for callers that choose their own storage key. */
export type CheckedUpload = Omit<StoredFile, 'storagePath' | 'storageDriver'> & { ext: string };

export interface UploadOptions {
  /** Allowed types (default: the storage's `defaultTypes`). */
  types?: readonly string[];
  /** Largest file in bytes; bigger ones get 413 TOO_LARGE. Products usually also limit this in multer. */
  maxBytes?: number;
  /** `inline` (default): scan now and refuse an infected file. `later`: mark it PENDING and let a job call `scanBuffer`. */
  scan?: 'inline' | 'later';
  /** Keep letters of any language in the file name (default: ASCII only, as VendorGate always has). */
  unicodeNames?: boolean;
}

type StoredRef = { storagePath: string; storageDriver: string };
type StoredDoc = StoredRef & { fileName: string; mimeType: string };

export interface Storage {
  /** The driver new files are written with. */
  primary: StorageDriver;
  /** The driver a stored row names: files remember their driver, so switching drivers doesn't break old files. */
  driverFor(name: string): StorageDriver;
  status(): { driver: DriverName; scan: 'none' | 'clamav'; bucket?: string };
  check(): Promise<string>;
  checkUpload(file: { buffer: Buffer; originalname: string }, opts?: UploadOptions): Promise<CheckedUpload>;
  storeUpload(tenantId: string, folder: string, file: { buffer: Buffer; originalname: string }, opts?: UploadOptions): Promise<StoredFile>;
  readForDownload(doc: StoredDoc, opts?: Pick<ReadOptions, 'disposition' | 'expiresInSeconds'>): Promise<{ stream: NodeJS.ReadableStream } | { url: string }>;
  readBytes(doc: StoredDoc): Promise<Buffer>;
  removeStored(doc: StoredRef): Promise<void>;
  sendStoredFile(res: Response, doc: StoredDoc, opts?: { disposition?: 'inline' | 'attachment' }): Promise<unknown>;
}

export async function createStorage(cfg: StorageConfig): Promise<Storage> {
  const log = cfg.logger ?? defaultLogger;
  const scanCfg = cfg.scan ?? { provider: 'none' as const };
  const defaultTypes = cfg.defaultTypes ?? DEFAULT_TYPES;
  const local = localDriver(cfg.localDir);
  // Cloud SDKs are imported only when that driver is configured (keeps start-up fast and light).
  let primary: StorageDriver = local;
  if (cfg.driver === 's3') {
    if (!cfg.s3) throw new Error('Storage driver s3 needs its settings (bucket and keys)');
    primary = (await import('./s3.js')).s3Driver(cfg.s3);
  } else if (cfg.driver === 'azure') {
    if (!cfg.azure) throw new Error('Storage driver azure needs its settings (connection string and container)');
    primary = (await import('./azure.js')).azureDriver(cfg.azure);
  }

  function driverFor(name: string) {
    if (name === primary.name) return primary;
    if (name === 'local') return local;
    throw new HttpError(500, `This file is stored with the "${name}" driver, which isn't configured on this server`);
  }

  async function checkUpload(file: { buffer: Buffer; originalname: string }, opts: UploadOptions = {}): Promise<CheckedUpload> {
    const allowed = opts.types ?? defaultTypes;
    if (opts.maxBytes !== undefined && file.buffer.length > opts.maxBytes) {
      throw new HttpError(413, `This file is too large (the limit is ${Math.floor(opts.maxBytes / (1024 * 1024))} MB)`, undefined, 'TOO_LARGE');
    }
    const sniffed = sniffType(file.buffer, { fileName: file.originalname });
    const type = sniffed && allowed.includes(sniffed) ? sniffed : null;
    if (!type) throw new HttpError(400, `Only real ${typesInWords(allowed)} files are accepted (the file’s contents don’t match)`, undefined, 'TYPE_NOT_ALLOWED');
    if (type === PDF && pdfLooksActive(file.buffer)) throw new HttpError(400, 'This PDF contains scripts or auto-run actions. Please print it to a plain PDF and upload again.', undefined, 'TYPE_NOT_ALLOWED');
    let scanStatus: ScanStatus = 'SKIPPED';
    if (scanCfg.provider === 'clamav') {
      if (opts.scan === 'later') scanStatus = 'PENDING';
      else {
        try {
          const r = await scanBuffer(file.buffer, { host: scanCfg.host ?? '127.0.0.1', port: scanCfg.port ?? 3310, timeoutMs: scanCfg.timeoutMs });
          if (!r.clean) { log.warn({ signature: r.signature }, 'infected upload blocked'); throw new HttpError(400, 'This file failed the virus scan and was not saved.', undefined, 'INFECTED'); }
          scanStatus = 'CLEAN';
        } catch (e) {
          if (e instanceof HttpError) throw e;
          log.error({ err: e }, 'virus scanner unavailable');
          throw new HttpError(503, 'Uploads are temporarily unavailable (virus scanner offline). Please try again shortly.', undefined, 'SCAN_UNAVAILABLE');
        }
      }
    }
    const { ext } = FILE_TYPES[type];
    return {
      mimeType: type, ext, size: file.buffer.length, scanStatus,
      sha256: crypto.createHash('sha256').update(file.buffer).digest('hex'),
      fileName: cleanFileName(file.originalname, { fallback: `document${ext}`, unicode: opts.unicodeNames }),
    };
  }

  async function storeUpload(tenantId: string, folder: string, file: { buffer: Buffer; originalname: string }, opts: UploadOptions = {}): Promise<StoredFile> {
    const checked = await checkUpload(file, opts);
    const key = `${tenantId}/${folder}/${crypto.randomUUID()}${checked.ext}`;
    await primary.put(key, file.buffer, checked.mimeType);
    const { ext: _ext, ...rest } = checked;
    return { storagePath: key, storageDriver: primary.name, ...rest };
  }

  const readForDownload: Storage['readForDownload'] = (doc, opts = {}) =>
    driverFor(doc.storageDriver).get(doc.storagePath, { fileName: doc.fileName, contentType: doc.mimeType, ...opts });

  async function readBytes(doc: StoredDoc): Promise<Buffer> {
    const r = await readForDownload(doc);
    if ('stream' in r) {
      const chunks: Buffer[] = [];
      for await (const c of r.stream as AsyncIterable<Buffer>) chunks.push(c);
      return Buffer.concat(chunks);
    }
    const res = await fetch(r.url);
    if (!res.ok) throw new Error(`storage fetch ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }

  async function removeStored(doc: StoredRef) {
    await driverFor(doc.storageDriver).remove(doc.storagePath).catch((e) => log.warn({ err: e }, 'failed to delete stored file'));
  }

  /** Send a stored file to the browser: signed URL for cloud storage, otherwise streamed in a locked-down sandbox. */
  async function sendStoredFile(res: Response, doc: StoredDoc, opts: { disposition?: 'inline' | 'attachment' } = {}) {
    const out = await readForDownload(doc, opts);
    res.setHeader('Cache-Control', 'private, no-store');
    if ('url' in out) return res.redirect(302, out.url); // cloud storage: short-lived signed URL
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
    res.setHeader('Content-Disposition', contentDisposition(doc.fileName, opts.disposition));
    out.stream.on('error', () => { if (!res.headersSent) res.status(404).end(); else res.end(); });
    out.stream.pipe(res);
    return undefined;
  }

  return {
    primary, driverFor, checkUpload, storeUpload, readForDownload, readBytes, removeStored, sendStoredFile,
    status: () => ({ driver: primary.name, scan: scanCfg.provider, bucket: cfg.driver === 's3' ? cfg.s3?.bucket : cfg.driver === 'azure' ? cfg.azure?.container : undefined }),
    check: () => primary.check(),
  };
}

/**
 * The storage settings every product reads from its environment, as a zod shape to spread into the product's env schema:
 * `z.object({ ...storageEnvShape(), … })`. Names match VendorGate's, so its Railway variables keep working.
 */
export function storageEnvShape(defaults: { azureContainer?: string; s3Region?: string } = {}) {
  return {
    STORAGE_DRIVER: z.enum(['local', 's3', 'azure']).default('local'),
    S3_BUCKET: z.string().optional(),
    S3_REGION: z.string().default(defaults.s3Region ?? 'ap-south-1'),
    /** For Railway buckets, Cloudflare R2, MinIO, Wasabi etc. Leave empty for AWS. */
    S3_ENDPOINT: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).default('false'),
    AZURE_STORAGE_CONNECTION_STRING: z.string().optional(),
    AZURE_STORAGE_CONTAINER: z.string().default(defaults.azureContainer ?? 'documents'),
    /** Virus scanning: 'none' or 'clamav' (clamd over TCP). */
    SCAN_PROVIDER: z.enum(['none', 'clamav']).default('none'),
    CLAMAV_HOST: z.string().default('127.0.0.1'),
    CLAMAV_PORT: z.coerce.number().default(3310),
  };
}

export type StorageEnv = z.infer<z.ZodObject<ReturnType<typeof storageEnvShape>>>;

/** Settings that are missing for the chosen driver, in plain English (empty when all is well). */
export function storageEnvProblems(e: StorageEnv): string[] {
  const out: string[] = [];
  if (e.STORAGE_DRIVER === 's3' && (!e.S3_BUCKET || !e.S3_ACCESS_KEY_ID || !e.S3_SECRET_ACCESS_KEY)) out.push('STORAGE_DRIVER=s3 needs S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY');
  if (e.STORAGE_DRIVER === 'azure' && !e.AZURE_STORAGE_CONNECTION_STRING) out.push('STORAGE_DRIVER=azure needs AZURE_STORAGE_CONNECTION_STRING');
  return out;
}

/** Turn the environment into `createStorage` settings. */
export function storageConfigFromEnv(e: StorageEnv, opts: { localDir: string; defaultTypes?: readonly string[]; logger?: Logger }): StorageConfig {
  const problems = storageEnvProblems(e);
  if (problems.length) throw new Error(problems.join('; '));
  return {
    driver: e.STORAGE_DRIVER,
    localDir: opts.localDir,
    s3: e.STORAGE_DRIVER === 's3' ? { bucket: e.S3_BUCKET!, region: e.S3_REGION, endpoint: e.S3_ENDPOINT, accessKeyId: e.S3_ACCESS_KEY_ID!, secretAccessKey: e.S3_SECRET_ACCESS_KEY!, forcePathStyle: e.S3_FORCE_PATH_STYLE === 'true' } : undefined,
    azure: e.STORAGE_DRIVER === 'azure' ? { connectionString: e.AZURE_STORAGE_CONNECTION_STRING!, container: e.AZURE_STORAGE_CONTAINER } : undefined,
    scan: { provider: e.SCAN_PROVIDER, host: e.CLAMAV_HOST, port: e.CLAMAV_PORT },
    defaultTypes: opts.defaultTypes,
    logger: opts.logger,
  };
}
