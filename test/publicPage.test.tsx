import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { PublicPage } from '../src/index';

describe('PublicPage', () => {
  it('renders the brand, title, sub line, content and foot', () => {
    const html = renderToStaticMarkup(<PublicPage title="Sign in" sub="One account for every product" foot={<a href="/signup">Create an account</a>}><form /></PublicPage>);
    expect(html).toContain('class="public-page"');
    expect(html).toContain('<div class="public-brand">Integrata</div>');
    expect(html).toContain('<h1 class="public-title">Sign in</h1>');
    expect(html).toContain('One account for every product');
    expect(html).toContain('href="/signup"');
  });
  it('uses tokens only in its CSS', () => {
    const css = fs.readFileSync('styles/layout.css', 'utf8');
    const block = css.slice(css.indexOf('/* Signed-out pages'));
    expect(block).not.toMatch(/#[0-9a-f]{3,6}\b|rgba?\(/i);
  });
});
