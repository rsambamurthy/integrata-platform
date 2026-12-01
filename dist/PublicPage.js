import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function PublicPage({ brand = 'Integrata', title, sub, children, foot, wide }) {
    return (_jsxs("main", { className: "public-page", children: [_jsxs("section", { className: `card pad public-card${wide ? ' wide' : ''}`, children: [_jsx("div", { className: "public-brand", children: brand }), _jsx("h1", { className: "public-title", children: title }), sub && _jsx("p", { className: "muted public-sub", children: sub }), children] }), foot && _jsx("div", { className: "public-foot small muted", children: foot })] }));
}
