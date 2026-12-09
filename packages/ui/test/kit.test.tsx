import { describe, expect, it, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import { AppFrame, Modal, Alert, Badge, Button, Pager, monogram, humanize, applyBranding, setProduct, configureUi, kt, ICONS } from '../src/index';

describe('format', () => {
  it('makes monograms', () => {
    expect(monogram('VendorGate')).toBe('VG');
    expect(monogram('Quayly')).toBe('QU');
    expect(monogram('Acme Supplier Portal')).toBe('AS');
  });
  it('humanizes codes', () => expect(humanize('IN_PROGRESS')).toBe('In progress'));
});

describe('text', () => {
  beforeEach(() => configureUi({}));
  it('falls back to English', () => expect(kt('common.close')).toBe('Close'));
  it('uses the product translator, and English when it returns the key', () => {
    configureUi({ t: (k) => (k === 'common.close' ? 'إغلاق' : k) });
    expect(kt('common.close')).toBe('إغلاق');
    expect(kt('common.next')).toBe('Next');
  });
});

describe('branding', () => {
  beforeEach(() => { document.documentElement.removeAttribute('style'); });
  it('keeps the Integrata look for the default colour', () => {
    applyBranding({ primaryColor: '#1F2758' });
    const s = document.documentElement.style;
    expect(s.getPropertyValue('--ig-brand')).toBe('#1F2758');
    expect(s.getPropertyValue('--ig-head')).toBe('');
    expect(s.getPropertyValue('--ig-accent')).toBe('');
  });
  it('uses a workspace colour for bar, accent, buttons and focus', () => {
    applyBranding({ primaryColor: '#0a7d4f', productName: 'Acme Suppliers' });
    const s = document.documentElement.style;
    expect(s.getPropertyValue('--ig-accent')).toBe('#0a7d4f');
    expect(s.getPropertyValue('--ig-btn')).toBe('#0a7d4f');
    expect(s.getPropertyValue('--ig-head')).toContain('color-mix');
    expect(document.title).toBe('Acme Suppliers');
  });
  it('ignores invalid colours', () => {
    applyBranding({ primaryColor: 'red;}' });
    expect(document.documentElement.style.getPropertyValue('--ig-brand')).toBe('#1f2758');
  });
  it('marks the product', () => { setProduct('quayly'); expect(document.documentElement.dataset.product).toBe('quayly'); });
});

describe('product switcher', () => {
  it('lists the products on the top bar, the current one marked, the others as links', () => {
    const products = [
      { key: 'gold', name: 'SmartAppt Gold', note: 'Park Avenue', href: 'https://gold.example/accounting', icon: 'workspace' },
      { key: 'ledger', name: 'Integrata Ledger', note: 'Books', current: true, icon: 'ledger' },
    ];
    const frame = renderToStaticMarkup(
      <MemoryRouter><AppFrame prefsKey="t" product="Integrata Ledger" workspace="Park Avenue" user={{ initials: 'AT', name: 'Asha' }} entries={[]} products={products}><p>x</p></AppFrame></MemoryRouter>);
    expect(frame).toContain('aria-label="Integrata products"');
    const none = renderToStaticMarkup(
      <MemoryRouter><AppFrame prefsKey="t" product="Quayly" workspace="Acme" user={{ initials: 'AR', name: 'Anita' }} entries={[]} products={[products[1]]}><p>x</p></AppFrame></MemoryRouter>);
    expect(none).not.toContain('Integrata products');
  });

  it('opens a menu with a link to each other product', async () => {
    const { ProductSwitcher } = await import('../src/index');
    const div = document.createElement('div');
    document.body.appendChild(div);
    const { createRoot } = await import('react-dom/client');
    const { act } = await import('react');
    const root = createRoot(div);
    await act(async () => root.render(<ProductSwitcher products={[
      { key: 'gold', name: 'SmartAppt Gold', href: 'https://gold.example/' }, { key: 'ledger', name: 'Integrata Ledger', current: true },
    ]} />));
    await act(async () => (div.querySelector('button') as HTMLButtonElement).click());
    const link = div.querySelector('a.af-switch-item') as HTMLAnchorElement;
    expect(link.href).toBe('https://gold.example/');
    expect(div.querySelector('[aria-current="page"]')?.textContent).toContain('Integrata Ledger');
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(div.querySelector('.af-switch-menu')).toBeNull();
    root.unmount();
  });
});

describe('components', () => {
  it('renders the frame with groups, the active page and a breadcrumb', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/admin/users']}>
        <AppFrame prefsKey="t" product="Quayly" workspace="Acme" user={{ initials: 'AR', name: 'Anita Rao', role: 'Admin' }}
          entries={[{ to: '/dashboard', label: 'Dashboard', icon: 'dashboard' }, { key: 'admin', label: 'Administration', icon: 'config', items: [{ to: '/admin/users', label: 'Users', icon: 'users' }] }]}>
          <p>content</p>
        </AppFrame>
      </MemoryRouter>);
    expect(html).toContain('af-header');
    expect(html).toContain('>QU<');
    expect(html).toContain('af-mg open has-active');
    expect(html).toContain('<div class="af-crumbs"><span>Administration</span><span>Users</span></div>');
    expect(html).toContain('aria-label="Navigation"');
  });
  it('renders buttons, badges and alerts by meaning', () => {
    expect(renderToStaticMarkup(<Button variant="danger" small>Delete</Button>)).toBe('<button type="button" class="btn btn-danger btn-sm">Delete</button>');
    expect(renderToStaticMarkup(<Button busy>Save</Button>)).toContain('disabled=""');
    expect(renderToStaticMarkup(<Badge tone="success">Approved</Badge>)).toBe('<span class="badge badge-success">Approved</span>');
    expect(renderToStaticMarkup(<Alert kind="error">x</Alert>)).toContain('role="alert"');
  });
  it('sizes modals', () => {
    expect(renderToStaticMarkup(<Modal title="T" onClose={() => {}}>x</Modal>)).toContain('class="modal "');
    expect(renderToStaticMarkup(<Modal title="T" wide onClose={() => {}}>x</Modal>)).toContain('modal-wide');
    expect(renderToStaticMarkup(<Modal title="T" size="xl" onClose={() => {}}>x</Modal>)).toContain('modal-xl');
  });
  it('pages only when needed', () => {
    expect(renderToStaticMarkup(<Pager page={1} pageSize={50} total={20} onPage={() => {}} />)).toBe('');
    expect(renderToStaticMarkup(<Pager page={2} pageSize={50} total={120} onPage={() => {}} />)).toContain('51–100 of 120');
  });
  it('has an icon for every sidebar name both products use', () => {
    for (const n of ['dashboard', 'vendors', 'contracts', 'sourcing', 'rfqs', 'jobs', 'consol', 'contacts', 'pricing', 'platform', 'menu', 'chevron']) expect(ICONS[n]).toBeTruthy();
  });
});

describe('styles', () => {
  const css = ['tokens', 'base', 'components', 'layout', 'badges'].map((f) => fs.readFileSync(`styles/${f}.css`, 'utf8')).join('\n');
  it('uses only --ig-* variables', () => {
    const others = [...css.matchAll(/var\(--([a-z0-9-]+)/g)].map((m) => m[1]).filter((v) => !v.startsWith('ig-'));
    expect(others).toEqual([]);
  });
  it('defines every variable it uses', () => {
    const used = new Set([...css.matchAll(/var\(--(ig-[a-z0-9-]+)/g)].map((m) => m[1]));
    for (const v of used) if (v !== 'ig-span') expect(css, v).toMatch(new RegExp(`--${v}:`));
  });
  it('ships the font files it declares', () => {
    const fonts = fs.readFileSync('styles/fonts.css', 'utf8');
    for (const m of fonts.matchAll(/url\('\.\/(fonts\/[^']+)'\)/g)) expect(fs.existsSync(`styles/${m[1]}`), m[1]).toBe(true);
  });
});
