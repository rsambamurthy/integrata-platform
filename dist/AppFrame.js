import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * The Integrata app frame (Integrata Standard §2.3), used by every product (same look as Integrata's SmartAppt):
 * a coloured top bar (menu button, logo, workspace chip, actions, user chip) and a white sidebar
 * with single links and collapsible groups. Colours follow the workspace brand (see applyBranding).
 * In Arabic the whole frame mirrors (sidebar on the right) through logical CSS properties.
 */
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { NavIcon } from './NavIcon.js';
import { monogram } from './format.js';
import { kt } from './text.js';
import { ProductSwitcher } from './ProductSwitcher.js';
const isGroup = (e) => 'items' in e;
/** Sidebar preferences, remembered on this device (per portal). */
function usePrefs(key) {
    const load = () => { try {
        return JSON.parse(localStorage.getItem(key) ?? '{}');
    }
    catch {
        return {};
    } };
    const [prefs, set] = useState(load);
    const update = (p) => { set(p); try {
        localStorage.setItem(key, JSON.stringify(p));
    }
    catch { /* ignore */ } };
    return [prefs, update];
}
const DOTS = ['#a855f7', '#3b82f6', '#2563eb', '#0ea5e9', '#14b8a6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899', '#6366f1'];
export function AppFrame({ prefsKey, logoUrl, logo, product, workspace, entries, actions, products, search, user, navLabel, menuLabels, sideFoot, children }) {
    const location = useLocation();
    const nav = navLabel ?? kt('frame.navigation');
    const ml = menuLabels ?? { open: kt('frame.openMenu'), close: kt('frame.closeMenu'), collapse: kt('frame.collapse'), expand: kt('frame.expand') };
    const [prefs, update] = usePrefs(prefsKey);
    const [menuOpen, setMenuOpen] = useState(false); // phone-size drawer
    useEffect(() => { setMenuOpen(false); }, [location.pathname]);
    const rail = !!prefs.rail;
    const active = (l) => (l.end ? location.pathname === l.to : location.pathname === l.to || location.pathname.startsWith(l.to + '/'));
    const groupActive = (g) => g.items.some(active);
    // Groups start closed except the one holding the current page; the user's choice is remembered.
    const isOpen = (g) => groupActive(g) || (prefs.open ?? []).includes(g.key);
    const toggle = (g) => {
        const open = new Set(prefs.open ?? []);
        if (open.has(g.key))
            open.delete(g.key);
        else
            open.add(g.key);
        update({ ...prefs, open: [...open] });
    };
    // Breadcrumb: the group and the page the current location belongs to.
    const under = (l) => location.pathname === l.to || location.pathname.startsWith(l.to + '/');
    const crumbs = [];
    for (const e of entries) {
        if (isGroup(e)) {
            const l = e.items.find(active) ?? e.items.find(under);
            if (l) {
                crumbs.push(e.label, l.label);
                break;
            }
        }
        else if (under(e)) {
            crumbs.push(e.label);
            break;
        }
    }
    const toggleMenu = () => { if (window.matchMedia('(max-width: 900px)').matches)
        setMenuOpen(!menuOpen);
    else
        update({ ...prefs, rail: !rail }); };
    const UserChip = () => {
        const body = _jsxs(_Fragment, { children: [_jsx("span", { className: "af-avatar", "aria-hidden": true, children: user.initials }), _jsxs("span", { className: "af-user-text", children: [_jsx("span", { className: "af-user-name", children: user.name }), user.role && _jsx("span", { className: "af-user-role", children: user.role })] })] });
        return user.to ? _jsx(NavLink, { to: user.to, className: "af-user-chip", title: user.title ?? user.name, children: body }) : _jsx("span", { className: "af-user-chip", title: user.title ?? user.name, children: body });
    };
    return (_jsxs("div", { className: `af ${rail ? 'af-rail' : ''} ${menuOpen ? 'af-menu-open' : ''}`, children: [_jsxs("header", { className: "af-header", children: [_jsx("button", { className: "af-hbtn af-hamburger", onClick: toggleMenu, "aria-label": menuOpen ? ml.close : rail ? ml.expand : ml.collapse, "aria-expanded": menuOpen || !rail, children: _jsx(NavIcon, { name: "menu", size: 20 }) }), _jsx("span", { className: "af-logo", children: logo ?? (logoUrl ? _jsx("img", { src: logoUrl, alt: "" }) : _jsx("span", { className: "af-mono", children: monogram(product) })) }), _jsx("span", { className: "af-product hide-sm", children: product }), _jsxs("span", { className: "af-chip", title: workspace, children: [_jsx(NavIcon, { name: "workspace", size: 14 }), _jsx("span", { children: workspace })] }), search, _jsx("span", { className: "af-spacer" }), _jsxs("div", { className: "af-actions", children: [products && products.length > 1 && _jsx(ProductSwitcher, { products: products }), actions] }), _jsx(UserChip, {})] }), _jsxs("div", { className: "af-body", children: [_jsxs("aside", { className: "af-side", "aria-label": nav, children: [_jsx("div", { className: "af-sb-head", children: nav }), _jsx("nav", { className: "af-nav", "aria-label": nav, children: entries.map((e) => {
                                    if (!isGroup(e))
                                        return _jsx(SingleLink, { l: e, rail: rail }, e.to);
                                    const open = isOpen(e) && !rail;
                                    const has = groupActive(e);
                                    return (_jsxs("div", { className: `af-mg ${open ? 'open' : ''} ${has ? 'has-active' : ''}`, children: [_jsxs("button", { type: "button", className: "af-mg-h", "aria-expanded": open, onClick: () => (rail ? update({ ...prefs, rail: false, open: [...new Set([...(prefs.open ?? []), e.key])] }) : toggle(e)), title: rail ? e.label : undefined, children: [_jsx("span", { className: "af-mg-ic", children: _jsx(NavIcon, { name: e.icon, size: 12 }) }), _jsx("span", { className: "af-mg-t", children: e.label }), _jsx("span", { className: "af-chev", children: _jsx(NavIcon, { name: "chevron", size: 12 }) })] }), open && (_jsx("div", { className: "af-mi-list", children: e.items.map((l, i) => (_jsxs(NavLink, { to: l.to, end: l.end, className: "af-mi", children: [_jsx("span", { className: "af-dot", style: { background: DOTS[i % DOTS.length] } }), _jsx("span", { className: "af-mi-t", children: l.label }), !!l.count && _jsx("span", { className: "af-count", "aria-label": l.countLabel, children: l.count }), l.tag && _jsx("span", { className: "af-tag", children: l.tag })] }, l.to))) }))] }, e.key));
                                }) }), sideFoot && _jsx("div", { className: "af-side-foot", children: sideFoot })] }), menuOpen && _jsx("button", { className: "af-scrim", "aria-label": ml.close, onClick: () => setMenuOpen(false) }), _jsxs("main", { className: "af-main", id: "main", children: [crumbs.length > 0 && _jsx("div", { className: "af-crumbs", children: crumbs.map((c) => _jsx("span", { children: c }, c)) }), children] })] })] }));
}
function SingleLink({ l, rail }) {
    return (_jsxs(NavLink, { to: l.to, end: l.end, className: "af-single", title: rail ? l.label : undefined, children: [_jsx("span", { className: "af-single-ic", children: _jsx(NavIcon, { name: l.icon, size: 14 }) }), _jsx("span", { className: "af-single-t", children: l.label }), !!l.count && _jsx("span", { className: "af-count", "aria-label": l.countLabel, children: l.count }), l.tag && _jsx("span", { className: "af-tag", children: l.tag })] }));
}
