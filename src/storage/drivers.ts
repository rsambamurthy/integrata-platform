/** Where file bytes live. Local disk for development and on-premises; S3-compatible and Azure drivers are in their own modules. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { HttpError } from '../http.js';

export type DriverName = 'local' | 's3' | 'azure';

export interface ReadOptions {
  fileName: string;
  contentType: string;
  /** `inline` (default) opens in the browser; `attachment` downloads. */
  disposition?: 'inline' | 'attachment';
  /** Life of a signed link, in seconds (default 60). */
  expiresInSeconds?: number;
}

export interface StorageDriver {
  name: DriverName;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Either a stream to pipe, or a short-lived URL to redirect the browser to. */
  get(key: string, opts: ReadOptions): Promise<{ stream: NodeJS.ReadableStream } | { url: string }>;
  remove(key: string): Promise<void>;
  /** A short status line, or throws when the store can't be reached. */
  check(): Promise<string>;
}

/** Keys look like tenantId/folder/uuid.pdf — anything that could escape the folder is refused. */
export function safeKey(key: string) {
  if (!/^[A-Za-z0-9._\-/]+$/.test(key) || key.includes('..') || key.startsWith('/')) throw new Error('Invalid storage key');
  return key;
}

/** `inline; filename="…"` with the name URL-encoded, so no quote or newline can break the header. */
export const contentDisposition = (fileName: string, disposition: 'inline' | 'attachment' = 'inline') =>
  `${disposition}; filename="${encodeURIComponent(fileName)}"`;

export function localDriver(dir: string): StorageDriver {
  const full = (k: string) => path.join(path.resolve(dir), safeKey(k));
  return {
    name: 'local',
    async put(key, body) { await fs.mkdir(path.dirname(full(key)), { recursive: true }); await fs.writeFile(full(key), body, { mode: 0o640 }); },
    async get(key) {
      const { createReadStream } = await import('node:fs');
      // A missing file is a 404 the person can understand, not a 500.
      try { await fs.access(full(key)); } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') throw new HttpError(404, 'This file is no longer available', undefined, 'NOT_FOUND');
        throw e;
      }
      return { stream: createReadStream(full(key)) };
    },
    async remove(key) { await fs.rm(full(key), { force: true }); },
    async check() { await fs.mkdir(path.resolve(dir), { recursive: true }); return `writing to ${path.resolve(dir)}`; },
  };
}
