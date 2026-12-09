import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = (f: string) => readFileSync(join(__dirname, '..', 'styles', f), 'utf8');

describe('0.6.2: Integrata Ledger accent and edge-to-edge cards', () => {
  it('gives Integrata Ledger its own accent', () => {
    expect(css('tokens.css')).toMatch(/\[data-product="ledger"\]\s*\{\s*--ig-accent:\s*#[0-9a-f]{6};/);
  });
  it('pads the title row of a card without padding (a table under a title)', () => {
    expect(css('layout.css')).toMatch(/\.card:not\(\.pad\) > \.card-title \{[^}]*padding:/);
  });
});
