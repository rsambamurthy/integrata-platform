import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { kt } from './text.js';
/** "1–50 of 3,012" with Previous / Next, for any server-paged list. Hidden when everything fits on one page. */
export function Pager({ page, pageSize, total, onPage }) {
    if (total <= pageSize)
        return null;
    const last = Math.ceil(total / pageSize);
    const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize);
    return (_jsxs("div", { className: "pager row-between pad", role: "navigation", "aria-label": kt('common.pages'), children: [_jsxs("span", { className: "muted small", children: [from.toLocaleString(), "\u2013", to.toLocaleString(), " ", kt('common.of'), " ", total.toLocaleString()] }), _jsxs("div", { className: "btn-row", children: [_jsx("button", { className: "btn btn-secondary btn-sm", disabled: page <= 1, onClick: () => onPage(page - 1), children: kt('common.previous') }), _jsx("button", { className: "btn btn-secondary btn-sm", disabled: page >= last, onClick: () => onPage(page + 1), children: kt('common.next') })] })] }));
}
