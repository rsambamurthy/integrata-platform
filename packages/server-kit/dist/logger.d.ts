/** Structured logs (pino): JSON in production, readable in development when pino-pretty is installed. Secrets are redacted. */
import { pino, type Logger } from 'pino';
export type { Logger };
export declare function createLogger(opts?: {
    level?: string;
    pretty?: boolean;
}): Logger;
/** The process-wide logger. */
export declare const logger: pino.Logger;
