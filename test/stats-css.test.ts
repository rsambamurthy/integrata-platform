import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = (f: string) => readFileSync(join(__dirname, '..', 'styles', f), 'utf8');
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));

describe('stats.css (stat tiles on their own)', () => {
  it('is exported and part of the full stylesheet', () => {
    expect(pkg.exports['./stats.css']).toBe('./styles/stats.css');
    expect(css('index.css')).toContain("@import './stats.css';");
  });

  it('styles only .stat* classes, with a fallback for every token, so a product not on the kit can load it alone', () => {
    const s = css('stats.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const selectors = [...s.matchAll(/(^|})\s*([^{}@]+)\{/g)].map((m) => m[2].trim()).filter((x) => !x.startsWith('@'));
    expect(selectors.length).toBeGreaterThan(5);
    for (const sel of selectors) for (const part of sel.split(',')) expect(part.trim(), sel).toMatch(/^\.stat/);
    expect(s).not.toMatch(/var\(--ig-[a-z0-9-]+\)/);
  });

  it('is the only place stat tiles are styled', () => {
    for (const f of ['layout.css', 'components.css', 'badges.css']) expect(css(f).replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\.stat[-.\s{:]/);
  });
});
