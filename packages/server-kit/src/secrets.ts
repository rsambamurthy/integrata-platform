/**
 * Secrets kept in a product's database (API keys of other systems, e-signature credentials): AES-256-GCM with a fresh
 * IV per value, in VendorGate's format `base64(iv).base64(tag).base64(ciphertext)`, so VendorGate's existing values
 * open with the same key. Keys are 32 bytes given in base64 (`openssl rand -base64 32`); earlier keys still open old
 * values after a rotation.
 */
import crypto from 'node:crypto';

export interface SecretBox {
  seal(plain: string): string;
  open(sealed: string): string;
  /** Whether a value looks sealed (three base64 parts). */
  isSealed(value: string): boolean;
}

function keyOf(k: string | Buffer): Buffer {
  const b = typeof k === 'string' ? Buffer.from(k.trim(), 'base64') : k;
  if (b.length !== 32) throw new Error('A secret key must be 32 bytes (openssl rand -base64 32)');
  return b;
}

const SHAPE = /^[A-Za-z0-9+/]+=*\.[A-Za-z0-9+/]+=*\.[A-Za-z0-9+/]*=*$/;

/**
 * `secretBox(process.env.SECRETS_KEY, process.env.SECRETS_KEY_PREVIOUS?.split(','))`. Without a key it refuses to
 * seal or open, unless `devFallback` names a development-only key (never in production).
 */
export function secretBox(key: string | Buffer | undefined | null, previous: (string | Buffer)[] = [], opts: { devFallback?: string } = {}): SecretBox {
  const current = key ? keyOf(key) : opts.devFallback ? crypto.createHash('sha256').update(opts.devFallback).digest() : null;
  const all = () => {
    if (!current) throw new Error('No secret key is set (SECRETS_KEY): secrets cannot be sealed or opened');
    return [current, ...previous.filter((p) => (typeof p === 'string' ? p.trim() : p.length)).map(keyOf)];
  };
  return {
    seal(plain) {
      const [k] = all();
      const iv = crypto.randomBytes(12);
      const c = crypto.createCipheriv('aes-256-gcm', k, iv);
      const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
      return [iv, c.getAuthTag(), ct].map((b) => b.toString('base64')).join('.');
    },
    open(sealed) {
      const [iv, tag, ct] = sealed.split('.').map((s) => Buffer.from(s, 'base64'));
      let last: unknown = new Error('Not a sealed value');
      for (const k of all()) {
        try {
          const d = crypto.createDecipheriv('aes-256-gcm', k, iv, { authTagLength: 16 });
          d.setAuthTag(tag);
          return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
        } catch (e) { last = e; }
      }
      throw last;
    },
    isSealed: (v) => SHAPE.test(v),
  };
}
