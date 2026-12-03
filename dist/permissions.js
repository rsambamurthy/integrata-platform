import { HttpError } from './http.js';
export function definePermissions(def) {
    const items = def.groups.flatMap((g) => g.items);
    const codes = items.map((i) => i.code);
    const byCode = new Map(items.map((i) => [i.code, i]));
    if (byCode.size !== codes.length)
        throw new Error('definePermissions: a permission code is listed twice');
    for (const i of items)
        for (const r of i.requires ?? [])
            if (!byCode.has(r))
                throw new Error(`definePermissions: ${i.code} requires unknown ${r}`);
    for (const r of def.roles)
        if (r.permissions !== 'all')
            for (const p of r.permissions)
                if (!byCode.has(p))
                    throw new Error(`definePermissions: role ${r.key} has unknown ${p}`);
    const has = (code) => byCode.has(code);
    const normalise = (list) => {
        const out = new Set();
        const add = (c) => { if (!has(c) || out.has(c))
            return; out.add(c); for (const r of byCode.get(c).requires ?? [])
            add(r); };
        for (const c of list ?? [])
            add(c);
        return codes.filter((c) => out.has(c));
    };
    const inPlan = (code, features) => {
        const f = byCode.get(code)?.feature;
        if (!features || !f)
            return true;
        return typeof f === 'string' ? !!features[f] : f.some((x) => features[x]);
    };
    const effective = (list, features) => new Set(normalise(list).filter((c) => inPlan(c, features)));
    const roleDefaults = (key) => {
        const r = def.roles.find((x) => x.key === key);
        if (!r)
            return [];
        return r.permissions === 'all' ? [...codes] : normalise(r.permissions);
    };
    return {
        groups: def.groups,
        items,
        codes,
        roles: def.roles,
        has,
        label: (code) => byCode.get(code)?.label ?? code,
        normalise,
        inPlan,
        visible: (features) => def.groups
            .map((g) => ({ ...g, items: g.items.filter((i) => inPlan(i.code, features)) }))
            .filter((g) => g.items.length > 0),
        effective,
        roleDefaults,
        rolesFor: (features) => def.roles.filter((r) => !r.feature || !features || !!features[r.feature]),
        require(get, need, opts = {}) {
            const wanted = (Array.isArray(need) ? need : [need]);
            for (const w of wanted)
                if (!has(w))
                    throw new Error(`require: unknown permission ${w}`);
            return (req, _res, next) => {
                Promise.resolve(get(req)).then((perms) => {
                    if (!perms)
                        return next(new HttpError(401, 'Please sign in', undefined, 'UNAUTHENTICATED'));
                    const set = perms instanceof Set ? perms : new Set(perms);
                    const ok = opts.anyOf ? wanted.some((w) => set.has(w)) : wanted.every((w) => set.has(w));
                    if (ok)
                        return next();
                    next(new HttpError(403, opts.message ?? 'You do not have access to this. Ask an administrator to add it to one of your roles.', undefined, 'PERMISSION_DENIED'));
                }, next);
            };
        },
    };
}
