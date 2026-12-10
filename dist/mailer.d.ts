import { type Logger } from './logger.js';
export interface Mail {
    to: string;
    subject: string;
    text: string;
    html?: string;
    replyTo?: string;
}
export interface Mailer {
    send(m: Mail): Promise<void>;
    /** Messages sent outside production, oldest first (at most 50). */
    outbox: Mail[];
    /** The last message to an address, for tests. */
    lastTo(to: string): Mail | undefined;
}
export declare function createMailer(opts: {
    smtpUrl?: string | null;
    from: string;
    production: boolean;
    logger?: Logger;
    quiet?: boolean;
}): Mailer;
