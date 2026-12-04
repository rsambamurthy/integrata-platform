import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { secretBox } from '../src/index.js';

const key = () => crypto.randomBytes(32).toString('base64');

describe('secretBox', () => {
  it('seals with a fresh IV each time and opens again', () => {
    const box = secretBox(key());
    const a = box.seal('lg_secret'), b = box.seal('lg_secret');
    expect(a).not.toBe(b);
    expect(box.isSealed(a)).toBe(true);
    expect(box.open(a)).toBe('lg_secret');
  });

  it('opens values sealed with an earlier key after a rotation, and refuses a tampered one', () => {
    const old = key(), next = key();
    const sealed = secretBox(old).seal('kept');
    expect(secretBox(next, [old]).open(sealed)).toBe('kept');
    expect(() => secretBox(next).open(sealed)).toThrow();
    const [iv, tag, ct] = sealed.split('.');
    const flipped = Buffer.from(ct, 'base64'); flipped[0] ^= 1;
    expect(() => secretBox(old).open([iv, tag, flipped.toString('base64')].join('.'))).toThrow();
  });

  it("opens VendorGate's existing format with the same key", () => {
    const k = crypto.randomBytes(32);
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', k, iv);
    const ct = Buffer.concat([c.update('vendorgate value', 'utf8'), c.final()]);
    const vg = [iv, c.getAuthTag(), ct].map((b) => b.toString('base64')).join('.');
    expect(secretBox(k.toString('base64')).open(vg)).toBe('vendorgate value');
  });

  it('refuses to work without a key unless a development key is named, and rejects a wrong-sized key', () => {
    expect(() => secretBox(undefined).seal('x')).toThrow(/SECRETS_KEY/);
    expect(secretBox(undefined, [], { devFallback: 'dev-only' }).open(secretBox(undefined, [], { devFallback: 'dev-only' }).seal('x'))).toBe('x');
    expect(() => secretBox('c2hvcnQ=')).toThrow(/32 bytes/);
  });
});
