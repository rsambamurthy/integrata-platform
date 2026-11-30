import { describe, expect, it, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Card, Field, FieldGrid, PageHeader, Stat, StatGrid, Table, HistoryCard, ExcelImportModal, ToastProvider,
  setLocale, num, money, moneyShort, fmtDate, fmtDateTime, fmtSize, configureUi } from '../src/index';

describe('formatters', () => {
  beforeEach(() => { setLocale({ locale: 'en-IN', currency: 'INR' }); configureUi({}); });
  it('uses Indian grouping in India', () => {
    expect(num(125000)).toBe('1,25,000');
    expect(money(125000)).toBe('₹1,25,000.00');
    expect(money(12500, 'USD', { display: 'code' })).toMatch(/^USD\s12,500\.00$/);
    expect(moneyShort(16400000)).toMatch(/Cr/);
    expect(money(null)).toBe('—');
  });
  it('follows the workspace locale', () => {
    setLocale({ locale: 'en-AE', currency: 'AED' });
    expect(money(1250.5)).toMatch(/AED\s1,250\.50/);
  });
  it('writes dates as 30 Nov 2026', () => {
    expect(fmtDate('2026-11-30T10:00:00Z')).toBe('30 Nov 2026');
    expect(fmtDate(null)).toBe('—');
    expect(fmtDateTime('2026-11-30T10:00:00Z')).toMatch(/30 Nov/);
  });
  it('lets the product write its own dates', () => {
    configureUi({ formatDate: (_v, withTime) => (withTime ? 'custom-time' : 'custom') });
    expect(fmtDate('2026-11-30')).toBe('custom');
    expect(fmtDateTime('2026-11-30')).toBe('custom-time');
  });
  it('sizes files', () => { expect(fmtSize(2048)).toBe('2 KB'); expect(fmtSize(3 * 1024 * 1024)).toBe('3.0 MB'); });
});

describe('layout', () => {
  it('renders the page header and card', () => {
    expect(renderToStaticMarkup(<PageHeader title="RFQs" sub="All enquiries" actions={<button>New</button>} />))
      .toBe('<div class="page-head"><div><h1>RFQs</h1><p class="muted">All enquiries</p></div><div class="head-actions"><button>New</button></div></div>');
    expect(renderToStaticMarkup(<Card title="Agents">x</Card>)).toContain('class="card pad"');
    expect(renderToStaticMarkup(<Card pad={false}>x</Card>)).toBe('<section class="card">x</section>');
  });
  it('ties a field label to its control', () => {
    const html = renderToStaticMarkup(<Field label="Email" required help="Work email" error="Required"><input /></Field>);
    const id = /<input id="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`<label for="${id}">Email<span class="req"> *</span></label>`);
    expect(html).toContain('has-error');
    expect(html).toContain('field-help');
  });
  it('ties the label through a product input component', () => {
    const MyInput = (p: { id?: string }) => <input className="input" {...p} />;
    const html = renderToStaticMarkup(<Field label="Company"><MyInput /></Field>);
    const id = /<input class="input" id="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`for="${id}"`);
  });
  it('keeps an id the control already has, and spans columns', () => {
    const html = renderToStaticMarkup(<FieldGrid cols={3}><Field label="Notes" span={2}><textarea id="notes" /></Field></FieldGrid>);
    expect(html).toContain('for="notes"');
    expect(html).toContain('data-span="2"');
    expect(html).toContain('repeat(3, minmax(0, 1fr))');
  });
  it('renders tables static or clickable, with an empty state', () => {
    const cols = [{ key: 'ref', label: 'Ref' }, { label: 'Amount', align: 'right' as const, render: (r: { amt: number }) => r.amt }];
    expect(renderToStaticMarkup(<Table columns={cols} rows={[]} empty="None" />)).toBe('<div class="empty">None</div>');
    const s = renderToStaticMarkup(<Table columns={cols} rows={[{ id: 1, ref: 'R1', amt: 5 }]} />);
    expect(s).toContain('class="table static"');
    expect(s).toContain('<td style="text-align:right">5</td>');
    expect(renderToStaticMarkup(<Table columns={cols} rows={[{ id: 1, ref: 'R1', amt: 5 }]} onRowClick={() => {}} compact />)).toContain('class="table compact"');
  });
  it('renders stats as tiles or buttons', () => {
    expect(renderToStaticMarkup(<StatGrid><Stat label="Open" value={3} tone="warning" /></StatGrid>))
      .toBe('<div class="stat-grid"><div class="stat stat-warning static"><span class="stat-n">3</span><span class="stat-l">Open</span></div></div>');
    expect(renderToStaticMarkup(<Stat label="All" value={9} active onClick={() => {}} />)).toContain('<button type="button" class="stat active" aria-pressed="true">');
  });
});

describe('shared cards and dialogs', () => {
  it('lists history', () => {
    setLocale({ locale: 'en-IN', currency: 'INR' });
    const html = renderToStaticMarkup(<HistoryCard rows={[{ actor: 'Anita', action: 'CONTRACT_SIGNED', detail: { reason: 'ok' }, createdAt: '2026-11-30T10:00:00Z' }]} actions={{}} />);
    expect(html).toContain('<strong>Contract signed</strong>');
    expect(html).toContain('Anita · 30 Nov');
    expect(renderToStaticMarkup(<HistoryCard rows={[]} actions={{}} />)).toContain('Nothing yet.');
  });
  it('opens the Excel import with the template link', () => {
    const html = renderToStaticMarkup(<ExcelImportModal title="Import" intro="Fill it in" templateHref="/api/x/template" send={async () => ({ ready: [], errors: [], created: [] })} columns={[]} onClose={() => {}} onDone={() => {}} />);
    expect(html).toContain('href="/api/x/template"');
    expect(html).toContain('Check the file');
  });
  it('provides toasts', () => { expect(renderToStaticMarkup(<ToastProvider><p>x</p></ToastProvider>)).toContain('class="toasts"'); });
});
