/** Page building blocks (Integrata Standard §2.4): page header, card, field, field grid, table and stat tiles. */
import { cloneElement, isValidElement, useId, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { kt } from './text.js';
import { Empty } from './ui.js';

/** Title, a muted line under it and buttons on the right. */
export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {actions && <div className="head-actions">{actions}</div>}
    </div>
  );
}

/** A white card. With a title (and optional actions) it gets a header row; `pad={false}` for edge-to-edge content such as tables. */
export function Card({ title, actions, children, pad = true, className = '' }: { title?: ReactNode; actions?: ReactNode; children?: ReactNode; pad?: boolean; className?: string }) {
  return (
    <section className={['card', pad ? 'pad' : '', className].filter(Boolean).join(' ')}>
      {(title || actions) && (
        <div className="card-title row-between">
          {title ? <h3>{title}</h3> : <span />}
          {actions && <div className="btn-row">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * A labelled form field. The label is tied to the control: give the control an id, or let the field add one.
 * `wide` spans the whole grid row; `span` spans that many columns.
 */
export function Field({ label, help, error, required, wide, span, children, className = '' }: {
  label: ReactNode; help?: ReactNode; error?: ReactNode; required?: boolean; wide?: boolean; span?: number; children: ReactNode; className?: string;
}) {
  const auto = useId();
  let id: string | undefined;
  let control = children;
  // One control (an <input>/<select>/<textarea>, or a product component that passes `id` on to one): tie the label to it.
  if (isValidElement(children) && (typeof children.type !== 'string' || ['input', 'select', 'textarea'].includes(children.type))) {
    const el = children as ReactElement<{ id?: string }>;
    id = el.props.id ?? auto;
    if (!el.props.id) control = cloneElement(el, { id });
  }
  const style = span && span > 1 ? ({ '--ig-span': span } as CSSProperties) : undefined;
  return (
    <div className={['field', wide ? 'field-wide' : '', error ? 'has-error' : '', className].filter(Boolean).join(' ')} data-span={span && span > 1 ? span : undefined} style={style}>
      <label htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>
      {control}
      {help && <span className="field-help">{help}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

/** Fields side by side: automatic columns (min 240px), or a fixed number with `cols`. */
export function FieldGrid({ cols, children }: { cols?: number; children: ReactNode }) {
  return <div className="field-grid" style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>{children}</div>;
}

export interface Column<R> { key?: string; label: ReactNode; render?: (row: R) => ReactNode; align?: 'left' | 'right' | 'center' }

/** A data table. Rows are clickable when `onRowClick` is given; otherwise the table is static. */
export function Table<R extends Record<string, any>>({ columns, rows, empty, onRowClick, rowKey = 'id', rowClass, compact }: {
  columns: Column<R>[]; rows: R[] | null | undefined; empty?: ReactNode; onRowClick?: (row: R) => void; rowKey?: string; rowClass?: (row: R) => string | undefined; compact?: boolean;
}) {
  if (!rows?.length) return <Empty>{empty ?? kt('table.empty')}</Empty>;
  const cls = ['table', onRowClick ? '' : 'static', compact ? 'compact' : ''].filter(Boolean).join(' ');
  const colKey = (c: Column<R>, i: number) => c.key ?? (typeof c.label === 'string' ? c.label : String(i));
  return (
    <div className="table-wrap">
      <table className={cls}>
        <thead><tr>{columns.map((c, i) => <th key={colKey(c, i)} style={c.align ? { textAlign: c.align } : undefined}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r[rowKey] ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined} className={[onRowClick ? 'clickable' : '', rowClass?.(r) ?? ''].filter(Boolean).join(' ') || undefined}>
              {columns.map((c, j) => <td key={colKey(c, j)} style={c.align ? { textAlign: c.align } : undefined}>{c.render ? c.render(r) : (c.key ? r[c.key] : null)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type StatTone = 'success' | 'warning' | 'error' | 'info';
/** A number tile. With `onClick` it is a button (e.g. a filter); `active` marks the chosen one. */
export function Stat({ label, value, tone, active, onClick, className = '' }: { label: ReactNode; value: ReactNode; tone?: StatTone; active?: boolean; onClick?: () => void; className?: string }) {
  const cls = ['stat', tone ? `stat-${tone}` : '', active ? 'active' : '', onClick ? '' : 'static', className].filter(Boolean).join(' ');
  const body = <><span className="stat-n">{value}</span><span className="stat-l">{label}</span></>;
  return onClick ? <button type="button" className={cls} onClick={onClick} aria-pressed={active}>{body}</button> : <div className={cls}>{body}</div>;
}

/** Stat tiles in a row that fits the screen. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="stat-grid">{children}</div>;
}
