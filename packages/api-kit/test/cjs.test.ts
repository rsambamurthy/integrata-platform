import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('CommonJS products (SmartAppt Gold)', () => {
  it('require() loads the kit (require(esm))', () => {
    const out = execFileSync(process.execPath, ['-e', "const k = require('@integrata/api-kit'); process.stdout.write(typeof k.ledgerClient + ' ' + typeof k.idempotency)"], { encoding: 'utf8' });
    expect(out).toBe('function function');
  });
});
