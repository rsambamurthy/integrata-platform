import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('CommonJS products', () => {
  it('require() loads the kit (require(esm), no top-level await)', () => {
    const out = execFileSync(process.execPath, ['-e', "const k = require('@integrata/server-kit'); process.stdout.write(typeof k.createJobs + ' ' + typeof k.logger.info)"], { encoding: 'utf8' });
    expect(out).toBe('function function');
  });
});
