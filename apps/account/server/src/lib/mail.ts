/** Sending email: SMTP when SMTP_URL is set, otherwise the log (development). Tests read `outbox`. */
import nodemailer from 'nodemailer';
import { logger } from '@integrata/server-kit';
import { env } from '../env.js';

export interface Mail { to: string; subject: string; text: string }
/** The last messages sent (kept in tests and development only). */
export const outbox: Mail[] = [];

const transport = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;

export async function sendMail(m: Mail) {
  if (!env.production) { outbox.push(m); if (outbox.length > 50) outbox.shift(); }
  if (!transport) { if (!env.test) logger.info({ to: m.to, subject: m.subject, text: m.text }, 'email (no SMTP_URL set)'); return; }
  await transport.sendMail({ from: env.MAIL_FROM, to: m.to, subject: m.subject, text: m.text });
}

export const link = (path: string) => `${env.baseUrl}${path}`;
