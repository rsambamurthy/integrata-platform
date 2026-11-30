import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** The History card on a record: audit entries with who, when and any label, remarks or reason. */
import { fmtDateTime, humanize } from './format.js';
import { kt } from './text.js';
export function HistoryCard({ rows, actions, extra, title }) {
    return (_jsxs("section", { className: "card pad section-card", children: [_jsx("h3", { children: title ?? kt('history.title') }), rows.length ? _jsx("ul", { className: "history-list small", style: { listStyle: 'none', padding: 0, margin: 0 }, children: rows.map((h, i) => (_jsxs("li", { style: { padding: '6px 0', borderBottom: '1px solid var(--ig-line, #e5e7eb)' }, children: [_jsx("strong", { children: actions[h.action] ?? humanize(h.action) }), typeof h.detail?.label === 'string' ? ` — ${h.detail.label}` : '', extra?.(h) ? ` — ${extra(h)}` : '', _jsxs("div", { className: "muted", children: [h.actor, " \u00B7 ", fmtDateTime(h.createdAt), typeof h.detail?.remarks === 'string' ? ` · “${h.detail.remarks}”` : '', typeof h.detail?.reason === 'string' ? ` · “${h.detail.reason}”` : '', h.detail?.from === 'excel' ? ' · from Excel' : ''] })] }, i))) }) : _jsx("p", { className: "muted small", children: kt('history.empty') })] }));
}
