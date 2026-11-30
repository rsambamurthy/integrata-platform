import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { kt } from './text.js';
/** Dialog with a coloured header, body and optional footer. Escape or a click outside closes it.
 *  Widths: normal 620px, `wide` 900px, `size="xl"` 1180px (comparisons and side-by-side forms). */
export function Modal({ title, onClose, children, footer, wide, size }) {
    const width = size ?? (wide ? 'wide' : 'normal');
    useEffect(() => {
        const h = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);
    return (_jsx("div", { className: "modal-backdrop", onMouseDown: (e) => e.target === e.currentTarget && onClose(), children: _jsxs("div", { className: `modal ${width === 'normal' ? '' : `modal-${width}`}`, role: "dialog", "aria-modal": "true", "aria-label": title, children: [_jsxs("div", { className: "modal-head", children: [_jsx("h3", { children: title }), _jsx("button", { className: "icon-btn", onClick: onClose, "aria-label": kt('common.close'), children: "\u2715" })] }), _jsx("div", { className: "modal-body", children: children }), footer && _jsx("div", { className: "modal-foot", children: footer })] }) }));
}
export function Alert({ kind = 'info', children }) {
    return _jsx("div", { className: `alert alert-${kind}`, role: kind === 'error' ? 'alert' : undefined, children: children });
}
export function Empty({ children }) {
    return _jsx("div", { className: "empty", children: children });
}
/** A status badge coloured by meaning, not by status name. */
export function Badge({ tone = 'neutral', children }) {
    return _jsx("span", { className: `badge badge-${tone}`, children: children });
}
/** Button with the standard variants; `busy` shows a small spinner and disables it. */
export function Button({ variant = 'primary', small, busy, className = '', children, disabled, type = 'button', ...rest }) {
    return (_jsxs("button", { type: type, className: `btn btn-${variant}${small ? ' btn-sm' : ''}${className ? ` ${className}` : ''}`, disabled: disabled || busy, ...rest, children: [busy && _jsx("span", { className: "spinner-sm", "aria-hidden": true }), children] }));
}
export const Spinner = ({ small }) => _jsx("span", { className: small ? 'spinner-sm' : 'spinner', role: "status", "aria-live": "polite" });
