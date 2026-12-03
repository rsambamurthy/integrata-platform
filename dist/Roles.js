import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
/** Ticking adds what a permission needs; unticking also removes what needed it. Result in catalogue order. */
export function togglePermission(groups, perms, code, on) {
    const all = groups.flatMap((g) => g.items);
    const set = new Set(perms);
    if (on) {
        const add = (c) => { if (set.has(c))
            return; set.add(c); for (const r of all.find((p) => p.code === c)?.requires ?? [])
            add(r); };
        add(code);
    }
    else {
        const drop = (c) => { set.delete(c); for (const p of all)
            if ((p.requires ?? []).includes(c) && set.has(p.code))
                drop(p.code); };
        drop(code);
    }
    return all.map((p) => p.code).filter((c) => set.has(c));
}
/** Grouped checkboxes for a role's permissions. */
export function PermissionPicker({ groups, value, onChange, disabled }) {
    return (_jsx("div", { className: "ig-perms", children: groups.map((g) => {
            const on = g.items.filter((i) => value.includes(i.code)).length;
            return (_jsxs("fieldset", { className: "ig-perm-group", children: [_jsxs("legend", { children: [g.name, " ", _jsxs("span", { className: "ig-muted", children: [on, "/", g.items.length] })] }), g.items.map((i) => (_jsxs("label", { className: "ig-check", children: [_jsx("input", { type: "checkbox", disabled: disabled, checked: value.includes(i.code), onChange: (e) => onChange(togglePermission(groups, value, i.code, e.target.checked)) }), _jsxs("span", { children: [_jsx("span", { className: "ig-check-label", children: i.label }), _jsx("span", { className: "ig-code", children: i.code })] })] }, i.code)))] }, g.name));
        }) }));
}
/** One role on the Roles screen: name, people holding it, description and its permissions as chips. */
export function RoleCard({ role, labelOf, actions, note }) {
    return (_jsxs("div", { className: "ig-role-card", children: [_jsxs("div", { className: "ig-role-head", children: [_jsx("h3", { children: role.name }), role.users !== undefined && _jsxs("span", { className: "ig-muted", children: [role.users, " ", role.users === 1 ? 'person' : 'people'] })] }), role.description && _jsx("p", { className: "ig-muted", children: role.description }), _jsx("div", { className: "ig-chips", children: role.permissions.length
                    ? role.permissions.map((p) => _jsx("span", { className: "ig-chip", title: labelOf(p), children: labelOf(p) }, p))
                    : _jsx("span", { className: "ig-muted", children: "No permissions \u2014 approval role only" }) }), note && _jsx("p", { className: "ig-role-note", children: note }), actions && _jsx("div", { className: "ig-role-actions", children: actions })] }));
}
/** The roles a person holds (several allowed): everything any of their roles allows. */
export function RolePicker({ roles, value, onChange, disabled }) {
    const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
    return (_jsx("div", { className: "ig-role-picker", children: roles.map((r) => (_jsxs("label", { className: "ig-check", children: [_jsx("input", { type: "checkbox", disabled: disabled, checked: value.includes(r.id), onChange: () => toggle(r.id) }), _jsxs("span", { children: [_jsx("span", { className: "ig-check-label", children: r.name }), r.description && _jsx("span", { className: "ig-muted ig-block", children: r.description })] })] }, r.id))) }));
}
