import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * Excel import in two goes, for any list: download the template, upload it to check (nothing is saved — rows that
 * would be imported and rows with problems are shown), then import. The product's server answers both with
 * { ready: [...], errors: [{ row, message }], created: [...] }; `send(file, query)` posts the file with the query
 * string (`commit=1` to import, plus any ticked `options`).
 */
import { useState } from 'react';
import { Alert, Modal } from './ui.js';
export function ExcelImportModal({ title, intro, templateHref, send: upload, options = [], columns, onClose, onDone }) {
    const [file, setFile] = useState();
    const [flags, setFlags] = useState({});
    const [res, setRes] = useState();
    const [error, setError] = useState();
    const [busy, setBusy] = useState(false);
    const query = (commit) => new URLSearchParams({ ...(commit ? { commit: '1' } : {}), ...Object.fromEntries(Object.entries(flags).filter(([, v]) => v).map(([k]) => [k, '1'])) }).toString();
    async function send(commit) {
        if (!file)
            return;
        setBusy(true);
        setError(undefined);
        try {
            const r = await upload(file, query(commit));
            if (commit)
                onDone(r.created.length);
            else
                setRes(r);
        }
        catch (e) {
            setError(e.message);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs(Modal, { title: title, wide: true, onClose: onClose, footer: _jsxs(_Fragment, { children: [_jsx("button", { className: "btn btn-secondary", onClick: onClose, children: "Close" }), res && res.ready.length > 0 && _jsxs("button", { className: "btn btn-primary", disabled: busy, onClick: () => send(true), children: ["Import ", res.ready.length, " row", res.ready.length === 1 ? '' : 's'] })] }), children: [_jsx("p", { className: "muted small", style: { marginTop: 0 }, children: intro }), _jsx("p", { children: _jsx("a", { className: "btn btn-secondary btn-sm", href: templateHref, children: "Download the template" }) }), _jsxs("div", { className: "field", children: [_jsx("label", { htmlFor: "import-file", children: "Filled-in template (.xlsx)" }), _jsx("input", { id: "import-file", type: "file", accept: ".xlsx", onChange: (e) => { setFile(e.target.files?.[0]); setRes(undefined); } })] }), options.map((o) => (_jsxs("label", { className: "check-item", children: [_jsx("input", { type: "checkbox", checked: !!flags[o.key], onChange: (e) => { setFlags({ ...flags, [o.key]: e.target.checked }); setRes(undefined); } }), _jsxs("span", { children: [_jsx("strong", { children: o.label }), o.help && _jsx("span", { className: "muted small block", children: o.help })] })] }, o.key))), _jsx("div", { className: "btn-row", children: _jsx("button", { className: "btn btn-secondary", disabled: !file || busy, onClick: () => send(false), children: "Check the file" }) }), error && _jsx(Alert, { kind: "error", children: error }), res && _jsxs(_Fragment, { children: [_jsxs(Alert, { kind: res.errors.length ? 'warning' : 'success', children: [res.ready.length, " row", res.ready.length === 1 ? '' : 's', " ready to import", res.errors.length ? `, ${res.errors.length} with problems (they are left out)` : '', ". Nothing has been saved yet."] }), res.errors.length > 0 && _jsx("ul", { className: "small", "aria-label": "Rows with problems", children: res.errors.map((e, i) => _jsxs("li", { children: [e.row ? `Row ${e.row}: ` : '', e.message] }, i)) }), res.ready.length > 0 && (_jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "table static compact", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Row" }), columns.map((c) => _jsx("th", { children: c.label }, c.label))] }) }), _jsx("tbody", { children: res.ready.slice(0, 100).map((r) => _jsxs("tr", { children: [_jsx("td", { children: r.row }), columns.map((c) => _jsx("td", { children: c.cell(r) }, c.label))] }, r.row)) })] }) }))] })] }));
}
