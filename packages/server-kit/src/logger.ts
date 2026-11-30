/** Structured logs (pino): JSON in production, readable in development when pino-pretty is installed. Secrets are redacted. */
import { pino, type Logger } from 'pino';
import { createRequire } from 'node:module';

export type { Logger };

function prettyAvailable() {
  try { createRequire(import.meta.url).resolve('pino-pretty'); return true; } catch { return false; }
}

export function createLogger(opts: { level?: string; pretty?: boolean } = {}): Logger {
  const isProd = process.env.NODE_ENV === 'production', isTest = process.env.NODE_ENV === 'test';
  const pretty = opts.pretty ?? (!isProd && !isTest && prettyAvailable());
  return pino({
    level: isTest ? 'silent' : opts.level ?? process.env.LOG_LEVEL ?? 'info',
    redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]', '*.password', '*.code', '*.secret', '*.token'],
    ...(pretty ? { transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname', sync: true } } } : {}),
  });
}

/** The process-wide logger. */
export const logger = createLogger();
