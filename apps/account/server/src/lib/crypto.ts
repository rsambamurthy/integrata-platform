/** Sealing secrets at rest and one-time tokens. */
import crypto from 'node:crypto';
import { env } from '../env.js';

const key = (purpose: string) => crypto.createHash('sha256').update(`${purpose}:${env.ACCOUNT_SECRET}`).digest();
const SEAL_KEY = key('seal');

/** AES-256-GCM, base64url "iv.tag.data". */
export function seal(plain: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', SEAL_KEY, iv);
  const data = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64url')).join('.');
}

export function unseal(sealed: string) {
  const [iv, tag, data] = sealed.split('.').map((s) => Buffer.from(s, 'base64url'));
  const d = crypto.createDecipheriv('aes-256-gcm', SEAL_KEY, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
/** A random token for links and cookies (32 bytes, base64url). */
export const newToken = () => crypto.randomBytes(32).toString('base64url');
/** Keys for oidc-provider's signed cookies. */
export const cookieKeys = () => [key('cookies').toString('base64url')];
