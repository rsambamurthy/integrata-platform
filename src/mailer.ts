/**
 * Sending email for every Integrata product (STANDARD.md §3.1: kit mailer, SMTP / Resend). SMTP when `smtpUrl` is set
 * (Resend, Zoho, SES… all take SMTP); otherwise messages are logged (development). Outside production the last 50
 * messages are kept in `outbox`, so tests can read them.
 */
import nodemailer from 'nodemailer';
import { logger as defaultLogger, type Logger } from './logger.js';

export interface Mail { to: string; subject: string; text: string; html?: string; replyTo?: string }

export interface Mailer {
  send(m: Mail): Promise<void>;
  /** Messages sent outside production, oldest first (at most 50). */
  outbox: Mail[];
  /** The last message to an address, for tests. */
  lastTo(to: string): Mail | undefined;
}

export function createMailer(opts: { smtpUrl?: string | null; from: string; production: boolean; logger?: Logger; quiet?: boolean }): Mailer {
  const log = opts.logger ?? defaultLogger;
  const transport = opts.smtpUrl ? nodemailer.createTransport(opts.smtpUrl) : null;
  const outbox: Mail[] = [];
  return {
    outbox,
    lastTo: (to) => [...outbox].reverse().find((m) => m.to.toLowerCase() === to.toLowerCase()),
    async send(m) {
      if (/[\r\n]/.test(m.to) || /[\r\n]/.test(m.subject)) throw new Error('Mail headers cannot contain line breaks');
      if (!opts.production) { outbox.push(m); if (outbox.length > 50) outbox.shift(); }
      if (!transport) { if (!opts.quiet) log.info({ to: m.to, subject: m.subject }, 'email not sent (no SMTP set)'); return; }
      await transport.sendMail({ from: opts.from, to: m.to, subject: m.subject, text: m.text, html: m.html, replyTo: m.replyTo });
    },
  };
}
