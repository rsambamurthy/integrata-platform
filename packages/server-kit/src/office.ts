/**
 * Document conversion with LibreOffice (headless soffice, installed in the product's Docker image): Word → PDF, old
 * spreadsheets (.xls, .ods) → .xlsx. Optional: without LibreOffice (or OFFICE_CONVERTER=off) convert() answers null.
 * Conversions run one at a time, each with a throw-away profile, and are killed after 60 seconds. No network is used.
 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { logger } from './logger.js';

const CANDIDATES = () => [process.env.SOFFICE_PATH, '/usr/bin/soffice', '/usr/bin/libreoffice', '/usr/lib/libreoffice/program/soffice', '/opt/libreoffice/program/soffice', 'C:\\Program Files\\LibreOffice\\program\\soffice.exe'];
const binary = () => (process.env.OFFICE_CONVERTER === 'off' ? null : CANDIDATES().find((p) => p && existsSync(p)) ?? null);
export const officeAvailable = () => !!binary();

let queue: Promise<unknown> = Promise.resolve();

/** Convert `input` (with extension `from`, e.g. "xls") to `to` (e.g. "xlsx", "pdf"); null when unavailable or it fails. */
export function convert(input: Buffer, from: string, to: string): Promise<Buffer | null> {
  const run = queue.then(() => doConvert(input, from, to), () => doConvert(input, from, to));
  queue = run.catch(() => null);
  return run;
}
/** Word → PDF. */
export const toPdf = (docx: Buffer) => convert(docx, 'docx', 'pdf');

async function doConvert(input: Buffer, from: string, to: string): Promise<Buffer | null> {
  const bin = binary();
  if (!bin) return null;
  const ext = from.replace(/[^a-z0-9]/gi, '').toLowerCase(), target = to.replace(/[^a-z0-9]/gi, '').toLowerCase();
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ig-office-'));
  try {
    await writeFile(path.join(dir, `in.${ext}`), input);
    await new Promise<void>((resolve, reject) => {
      execFile(bin, [`-env:UserInstallation=file://${path.join(dir, 'profile').replace(/\\/g, '/')}`, '--headless', '--norestore', '--convert-to', target, '--outdir', dir, path.join(dir, `in.${ext}`)],
        { timeout: 60_000, env: { ...process.env, HOME: dir } }, (err) => (err ? reject(err) : resolve()));
    });
    return await readFile(path.join(dir, `in.${target}`));
  } catch (err) {
    logger.error({ err, from: ext, to: target }, 'document conversion failed');
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
