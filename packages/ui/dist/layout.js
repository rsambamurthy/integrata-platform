import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/** Page building blocks (Integrata Standard §2.4): page header, card, field, field grid, table and stat tiles. */
import { cloneElement, isValidElement, useId } from 'react';
import { kt } from './text.js';
import { Empty } from './ui.js';
/** Title, a muted line under it and buttons on the right. */
export function PageHeader({ title, sub, actions }) {
    return (_jsxs("div", { className: "page-head", children: [_jsxs("div", { children: [_jsx("h1", { children: title }), sub && _jsx("p", { className: "muted", children: sub })] }), actions && _jsx("div", { className: "head-actions", children: actions })] }));
}
/** A white card. With a title (and optional actions) it gets a header row; `pad={false}` for edge-to-edge content such as tables. */
export function Card({ title, actions, children, pad = true, className = '' }) {
    return (_jsxs("section", { className: ['card', pad ? 'pad' : '', className].filter(Boolean).join(' '), children: [(title || actions) && (_jsxs("div", { className: "card-title row-between", children: [title ? _jsx("h3", { children: title }) : _jsx("span", {}), actions && _jsx("div", { className: "btn-row", children: actions })] })), children] }));
}
/**
 * A labelled form field. The label is tied to the control: give the control an id, or let the field add one.
 * `wide` spans the whole grid row; `span` spans that many columns.
 */
export function Field({ label, help, error, required, wide, span, children, className = '' }) {
    const auto = useId();
    let id;
    let control = children;
    // One control (an <input>/<select>/<textarea>, or a product component that passes `id` on to one): tie the label to it.
    if (isValidElement(children) && (typeof children.type !== 'string' || ['input', 'select', 'textarea'].includes(children.type))) {
        const el = children;
        id = el.props.id ?? auto;
        if (!el.props.id)
            control = cloneElement(el, { id });
    }
    const style = span && span > 1 ? { '--ig-span': span } : undefined;
    return (_jsxs("div", { className: ['field', wide ? 'field-wide' : '', error ? 'has-error' : '', className].filter(Boolean).join(' '), "data-span": span && span > 1 ? span : undefined, style: style, children: [_jsxs("label", { htmlFor: id, children: [label, required && _jsx("span", { className: "req", children: " *" })] }), control, help && _jsx("span", { className: "field-help", children: help }), error && _jsx("span", { className: "field-error", role: "alert", children: error })] }));
}
/** Fields side by side: automatic columns (min 240px), or a fixed number with `cols`. */
export function FieldGrid({ cols, children }) {
    return _jsx("div", { className: "field-grid", style: cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined, children: children });
}
/** A data table. Rows are clickable when `onRowClick` is given; otherwise the table is static. */
export function Table({ columns, rows, empty, onRowClick, rowKey = 'id', rowClass, compact }) {
    if (!rows?.length)
        return _jsx(Empty, { children: empty ?? kt('table.empty') });
    const cls = ['table', onRowClick ? '' : 'static', compact ? 'compact' : ''].filter(Boolean).join(' ');
    const colKey = (c, i) => c.key ?? (typeof c.label === 'string' ? c.label : String(i));
    return (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: cls, children: [_jsx("thead", { children: _jsx("tr", { children: columns.map((c, i) => _jsx("th", { style: c.align ? { textAlign: c.align } : undefined, children: c.label }, colKey(c, i))) }) }), _jsx("tbody", { children: rows.map((r, i) => (_jsx("tr", { onClick: onRowClick ? () => onRowClick(r) : undefined, className: [onRowClick ? 'clickable' : '', rowClass?.(r) ?? ''].filter(Boolean).join(' ') || undefined, children: columns.map((c, j) => _jsx("td", { style: c.align ? { textAlign: c.align } : undefined, children: c.render ? c.render(r) : (c.key ? r[c.key] : null) }, colKey(c, j))) }, r[rowKey] ?? i))) })] }) }));
}
/** A number tile. With `onClick` it is a button (e.g. a filter); `active` marks the chosen one. */
export function Stat({ label, value, tone, active, onClick, className = '' }) {
    const cls = ['stat', tone ? `stat-${tone}` : '', active ? 'active' : '', onClick ? '' : 'static', className].filter(Boolean).join(' ');
    const body = _jsxs(_Fragment, { children: [_jsx("span", { className: "stat-n", children: value }), _jsx("span", { className: "stat-l", children: label })] });
    return onClick ? _jsx("button", { type: "button", className: cls, onClick: onClick, "aria-pressed": active, children: body }) : _jsx("div", { className: cls, children: body });
}
/** Stat tiles in a row that fits the screen. */
export function StatGrid({ children }) {
    return _jsx("div", { className: "stat-grid", children: children });
}
