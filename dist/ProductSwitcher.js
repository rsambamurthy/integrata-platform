import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * The product switcher (Integrata Standard §2.3): a button on the top bar that lists the Integrata products the person
 * can open — the current one marked — so they move between them (SmartAppt Gold → Integrata Ledger and back). Each
 * product passes the list it knows; a link opens in the same tab. AppFrame shows it when `products` is given.
 */
import { useEffect, useRef, useState } from 'react';
import { NavIcon } from './NavIcon.js';
import { kt } from './text.js';
export function ProductSwitcher({ products, label }) {
    const [open, setOpen] = useState(false);
    const box = useRef(null);
    const title = label ?? kt('frame.products');
    useEffect(() => {
        if (!open)
            return;
        const away = (e) => { if (!box.current?.contains(e.target))
            setOpen(false); };
        const esc = (e) => { if (e.key === 'Escape')
            setOpen(false); };
        document.addEventListener('mousedown', away);
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
    }, [open]);
    return (_jsxs("div", { className: "af-switch", ref: box, children: [_jsx("button", { type: "button", className: "af-hbtn", "aria-label": title, title: title, "aria-haspopup": "menu", "aria-expanded": open, onClick: () => setOpen(!open), children: _jsx(NavIcon, { name: "apps", size: 18 }) }), open && (_jsxs("div", { className: "af-switch-menu", role: "menu", "aria-label": title, children: [_jsx("div", { className: "af-switch-title", children: title }), products.map((p) => {
                        const body = (_jsxs(_Fragment, { children: [_jsx("span", { className: "af-switch-ic", children: _jsx(NavIcon, { name: p.icon ?? 'workspace', size: 16 }) }), _jsxs("span", { className: "af-switch-text", children: [_jsx("span", { className: "af-switch-name", children: p.name }), p.note && _jsx("span", { className: "af-switch-note", children: p.note })] }), p.current && _jsx("span", { className: "af-switch-here", children: kt('frame.current') })] }));
                        return p.current || !p.href
                            ? _jsx("div", { className: "af-switch-item current", role: "menuitem", "aria-current": p.current ? 'page' : undefined, children: body }, p.key)
                            : _jsx("a", { className: "af-switch-item", role: "menuitem", href: p.href, children: body }, p.key);
                    })] }))] }));
}
